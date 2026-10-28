// Janela nativa: winit + Servo embutido. A página é servida interceptando
// http://ofr.localhost/ (origem estável, então o localStorage persiste); a API
// recebe o corpo puxando-o da página com evaluate_javascript (ver web/desktop.js).
use std::cell::{Cell, RefCell};
use std::collections::HashMap;
use std::path::PathBuf;
use std::rc::Rc;
use std::sync::{Arc, Mutex};

use base64::Engine;
use euclid::Scale;
use http::header::{CONTENT_TYPE, HeaderMap, HeaderValue};
use http::StatusCode;
use serde::Deserialize;
use servo::{
Code, ConsoleLogLevel, Cursor, DevicePoint, EmbedderControl, EventLoopWaker, InputEvent, Key,
KeyState, KeyboardEvent, Location, Modifiers, MouseButton, MouseButtonAction, MouseButtonEvent,
MouseLeftViewportEvent, MouseMoveEvent, NamedKey, Opts, RenderingContext, Servo, ServoBuilder,
SimpleDialog, WebResourceLoad, WebResourceResponse, WebView, WebViewBuilder, WebViewDelegate,
WebViewPoint, WheelDelta, WheelEvent, WheelMode, WindowRenderingContext,
};
use url::Url;
use winit::application::ApplicationHandler;
use winit::event::{ElementState, MouseScrollDelta, WindowEvent};
use winit::event_loop::{ActiveEventLoop, EventLoop, EventLoopProxy};
use winit::keyboard::{self, KeyLocation, PhysicalKey};
use winit::raw_window_handle::{HasDisplayHandle, HasWindowHandle};
use winit::window::{CursorIcon, Window, WindowId};

use crate::{db, fr3, fr3_import, model, sql};

const HOST: &str = "ofr.localhost";

pub fn run() {
let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
let event_loop = EventLoop::with_user_event().build().expect("loop de eventos");
let mut app = App::Inicial(Waker(event_loop.create_proxy()));
if let Err(e) = event_loop.run_app(&mut app) {
eprintln!("erro: {e}");
std::process::exit(1);
}
}

#[derive(Clone)]
struct Waker(EventLoopProxy<()>);

impl EventLoopWaker for Waker {
fn clone_box(&self) -> Box<dyn EventLoopWaker> {
Box::new(self.clone())
}
fn wake(&self) {
let _ = self.0.send_event(());
}
}

enum App {
Inicial(Waker),
Rodando(Rc<Estado>),
}

// Pedido à API à espera do corpo (body None) ou pronto para responder.
struct Job {
url: Url,
load: WebResourceLoad,
body: Option<String>,
}

struct Estado {
window: Window,
servo: Servo,
rc: Rc<WindowRenderingContext>,
webview: RefCell<Option<WebView>>,
ponto: Cell<DevicePoint>,
mods: Cell<Modifiers>,
jobs: Rc<RefCell<Vec<Job>>>,
// /api/query roda na thread do db; a resposta volta por `prontos`
db: db::Executor,
prontos: Prontos,
pendentes: RefCell<HashMap<u64, (Url, WebResourceLoad)>>,
seq: Cell<u64>,
}

type Prontos = Arc<Mutex<Vec<(u64, Result<Vec<u8>, String>)>>>;

fn config_dir() -> PathBuf {
let base = std::env::var_os("XDG_CONFIG_HOME")
.map(PathBuf::from)
.or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".config")))
.unwrap_or_else(|| PathBuf::from("."));
base.join("open-fast-report")
}

impl ApplicationHandler for App {
fn resumed(&mut self, event_loop: &ActiveEventLoop) {
let App::Inicial(waker) = self else { return };
let attrs = Window::default_attributes()
.with_title("Open Fast Report")
.with_inner_size(winit::dpi::LogicalSize::new(1400.0, 900.0));
let window = event_loop.create_window(attrs).expect("janela");
let rc = Rc::new(
WindowRenderingContext::new(
event_loop.display_handle().expect("display"),
window.window_handle().expect("handle da janela"),
window.inner_size(),
)
.expect("contexto de renderização"),
);
let _ = rc.make_current();
let dir = config_dir();
let _ = std::fs::create_dir_all(&dir);
let servo = ServoBuilder::default()
.event_loop_waker(Box::new(waker.clone()))
.opts(Opts {
config_dir: Some(dir),
temporary_storage: false,
..Default::default()
})
.build();
servo.setup_logging();
let prontos = Prontos::default();
let (fila, w) = (prontos.clone(), waker.clone());
let executor = db::Executor::new(move |id, r| {
fila.lock().unwrap().push((id, r));
w.wake();
});
let estado = Rc::new(Estado {
window,
servo,
rc,
webview: RefCell::new(None),
ponto: Cell::new(DevicePoint::zero()),
mods: Cell::new(Modifiers::empty()),
jobs: Rc::default(),
db: executor,
prontos,
pendentes: RefCell::default(),
seq: Cell::new(0),
});
let webview = WebViewBuilder::new(&estado.servo, estado.rc.clone())
.url(Url::parse(&format!("http://{HOST}/")).unwrap())
.hidpi_scale_factor(Scale::new(estado.window.scale_factor() as f32))
.delegate(estado.clone())
.build();
webview.set_focused(true);
*estado.webview.borrow_mut() = Some(webview);
*self = App::Rodando(estado);
}

fn user_event(&mut self, _: &ActiveEventLoop, _: ()) {
if let App::Rodando(e) = self {
e.tick();
}
}

fn window_event(&mut self, event_loop: &ActiveEventLoop, _: WindowId, event: WindowEvent) {
let App::Rodando(e) = self else { return };
e.tick();
let Some(wv) = e.webview.borrow().clone() else { return };
match event {
WindowEvent::CloseRequested => event_loop.exit(),
WindowEvent::RedrawRequested => {
wv.paint();
e.rc.present();
}
WindowEvent::Resized(size) => wv.resize(size),
WindowEvent::ScaleFactorChanged { scale_factor, .. } => {
wv.set_hidpi_scale_factor(Scale::new(scale_factor as f32))
}
WindowEvent::Focused(f) => wv.set_focused(f),
WindowEvent::CursorMoved { position, .. } => {
let p = DevicePoint::new(position.x as f32, position.y as f32);
e.ponto.set(p);
wv.notify_input_event(InputEvent::MouseMove(MouseMoveEvent::new(WebViewPoint::Device(p))));
}
WindowEvent::CursorLeft { .. } => {
wv.notify_input_event(InputEvent::MouseLeftViewport(MouseLeftViewportEvent {
focus_moving_to_another_iframe: false,
}));
}
WindowEvent::MouseInput { state, button, .. } => {
use winit::event::MouseButton as B;
let button = match button {
B::Left => MouseButton::Primary,
B::Right => MouseButton::Secondary,
B::Middle => MouseButton::Auxiliary,
B::Back => MouseButton::Back,
B::Forward => MouseButton::Forward,
B::Other(n) => MouseButton::Other(n),
};
let action = match state {
ElementState::Pressed => MouseButtonAction::Down,
ElementState::Released => MouseButtonAction::Up,
};
let p = WebViewPoint::Device(e.ponto.get());
wv.notify_input_event(InputEvent::MouseButton(MouseButtonEvent::new(action, button, p)));
}
WindowEvent::MouseWheel { delta, .. } => {
let (x, y, mode) = match delta {
MouseScrollDelta::LineDelta(dx, dy) => ((dx * 76.0) as f64, (dy * 76.0) as f64, WheelMode::DeltaLine),
MouseScrollDelta::PixelDelta(d) => (d.x, d.y, WheelMode::DeltaPixel),
};
let delta = WheelDelta { x, y, z: 0.0, mode };
wv.notify_input_event(InputEvent::Wheel(WheelEvent::new(delta, WebViewPoint::Device(e.ponto.get()))));
}
WindowEvent::ModifiersChanged(m) => {
let s = m.state();
let mut mods = Modifiers::empty();
mods.set(Modifiers::SHIFT, s.shift_key());
mods.set(Modifiers::CONTROL, s.control_key());
mods.set(Modifiers::ALT, s.alt_key());
mods.set(Modifiers::META, s.super_key());
e.mods.set(mods);
}
WindowEvent::KeyboardInput { event: k, .. } => {
let key = match &k.logical_key {
keyboard::Key::Named(keyboard::NamedKey::Space) => Key::Character(" ".into()),
keyboard::Key::Named(n) => Key::Named(format!("{n:?}").parse().unwrap_or(NamedKey::Unidentified)),
// texto composto (tecla morta: ´ + a = á) vem em `text`
keyboard::Key::Character(c) => Key::Character(k.text.as_deref().unwrap_or(c).to_string()),
keyboard::Key::Dead(_) => Key::Named(NamedKey::Dead),
_ => Key::Named(NamedKey::Unidentified),
};
let code = match k.physical_key {
PhysicalKey::Code(c) => format!("{c:?}").parse().unwrap_or(Code::Unidentified),
_ => Code::Unidentified,
};
let location = match k.location {
KeyLocation::Left => Location::Left,
KeyLocation::Right => Location::Right,
KeyLocation::Numpad => Location::Numpad,
KeyLocation::Standard => Location::Standard,
};
let state = match k.state {
ElementState::Pressed => KeyState::Down,
ElementState::Released => KeyState::Up,
};
wv.notify_input_event(InputEvent::Keyboard(KeyboardEvent::new_without_event(
state, key, code, location, e.mods.get(), k.repeat, false,
)));
}
_ => {}
}
}
}

impl Estado {
fn tick(&self) {
self.servo.spin_event_loop();
let jobs = std::mem::take(&mut *self.jobs.borrow_mut());
for job in jobs {
self.job(job);
}
let prontos = std::mem::take(&mut *self.prontos.lock().unwrap());
for (id, r) in prontos {
let Some((url, load)) = self.pendentes.borrow_mut().remove(&id) else { continue };
match r {
Ok(out) => responder(load, url, StatusCode::OK, JSON, out),
Err(e) => responder(load, url, StatusCode::BAD_REQUEST, TEXT, e.into_bytes()),
}
self.window.request_redraw();
}
}

fn job(&self, job: Job) {
let Job { url, load, body } = job;
let Some(body) = body else {
// puxa o corpo guardado pela página; volta à fila já com ele
let Some(wv) = self.webview.borrow().clone() else { return };
let k = query(&url, "k").unwrap_or_default();
let jobs = self.jobs.clone();
wv.evaluate_javascript(format!("__ofrTake({})", serde_json::to_string(&k).unwrap()), move |r| {
let body = match r {
Ok(servo::JSValue::String(s)) => s,
_ => String::new(),
};
jobs.borrow_mut().push(Job { url, load, body: Some(body) });
});
return;
};
if url.path() == "/api/query" {
let id = self.seq.get() + 1;
self.seq.set(id);
self.pendentes.borrow_mut().insert(id, (url, load));
self.db.enviar(id, body);
return;
}
let (code, ctype, out) = match api(&url, &body) {
Ok((ctype, out)) => (StatusCode::OK, ctype, out),
Err(e) => (StatusCode::BAD_REQUEST, TEXT, e.into_bytes()),
};
responder(load, url, code, ctype, out);
self.window.request_redraw();
}
}

const TEXT: &str = "text/plain; charset=utf-8";
const JSON: &str = "application/json; charset=utf-8";

fn query(url: &Url, k: &str) -> Option<String> {
url.query_pairs().find(|(a, _)| a == k).map(|(_, v)| v.into_owned())
}

fn responder(load: WebResourceLoad, url: Url, code: StatusCode, ctype: &str, body: Vec<u8>) {
let mut h = HeaderMap::new();
h.insert(CONTENT_TYPE, HeaderValue::from_str(ctype).unwrap());
let mut r = load.intercept(WebResourceResponse::new(url).headers(h).status_code(code));
r.send_body_data(body);
r.finish();
}

fn asset(path: &str) -> Option<(&'static str, Vec<u8>)> {
Some(match path {
"/" | "/index.html" => (
"text/html; charset=utf-8",
include_str!("../web/index.html")
.replacen("<script src=\"/app.js\">", "<script src=\"/desktop.js\"></script><script src=\"/app.js\">", 1)
.into_bytes(),
),
"/app.js" => ("text/javascript; charset=utf-8", include_str!("../web/app.js").into()),
"/desktop.js" => ("text/javascript; charset=utf-8", include_str!("../web/desktop.js").into()),
"/rolagem.js" => ("text/javascript; charset=utf-8", include_str!("../web/rolagem.js").into()),
"/pascal.js" => ("text/javascript; charset=utf-8", include_str!("../web/pascal.js").into()),
"/style.css" => ("text/css; charset=utf-8", include_str!("../web/style.css").into()),
// extras que não vão pro repositório: <config>/open-fast-report/local/
p if p.starts_with("/local/") => {
let rel = &p[7..];
if rel.split('/').any(|s| s.is_empty() || s.starts_with('.')) {
return None;
}
let ctype = if rel.ends_with(".json") { JSON } else { "application/octet-stream" };
(ctype, std::fs::read(config_dir().join("local").join(rel)).ok()?)
}
_ => return None,
})
}

#[derive(Deserialize)]
struct FieldsReq {
sql: String,
}

fn api(url: &Url, body: &str) -> Result<(&'static str, Vec<u8>), String> {
match url.path() {
"/api/export" => {
let r: model::Report = serde_json::from_str(body).map_err(|e| e.to_string())?;
Ok(("application/xml; charset=utf-8", fr3::to_fr3(&r).into_bytes()))
}
"/api/import" => {
let raw = base64::engine::general_purpose::STANDARD.decode(body).map_err(|e| e.to_string())?;
let r = fr3_import::from_fr3(&fr3_import::decode_bytes(&raw))?;
Ok((JSON, serde_json::to_vec(&r).map_err(|e| e.to_string())?))
}
"/api/fields" => {
let q: FieldsReq = serde_json::from_str(body).map_err(|e| e.to_string())?;
Ok((JSON, serde_json::to_vec(&sql::detect_fields(&q.sql)).map_err(|e| e.to_string())?))
}
"/api/save" => {
let name = query(url, "name").unwrap_or_else(|| "relatorio".into());
let Some(path) = rfd::FileDialog::new().set_file_name(&name).save_file() else {
return Ok((TEXT, b"cancelado".to_vec()));
};
std::fs::write(&path, body).map_err(|e| format!("{}: {e}", path.display()))?;
Ok((TEXT, b"ok".to_vec()))
}
_ => Err("não encontrado".into()),
}
}

// Filtro do <input accept>: ".json", "application/json", "image/png" -> extensão
fn extensao(p: &str) -> String {
let p = p.trim().trim_start_matches('.');
p.rsplit('/').next().unwrap_or(p).to_lowercase()
}

impl WebViewDelegate for Estado {
fn notify_new_frame_ready(&self, _: WebView) {
self.window.request_redraw();
}

fn notify_page_title_changed(&self, _: WebView, title: Option<String>) {
self.window.set_title(title.as_deref().unwrap_or("Open Fast Report"));
}

fn notify_cursor_changed(&self, _: WebView, cursor: Cursor) {
let icon = match cursor {
Cursor::None => return self.window.set_cursor_visible(false),
Cursor::Pointer => CursorIcon::Pointer,
Cursor::ContextMenu => CursorIcon::ContextMenu,
Cursor::Help => CursorIcon::Help,
Cursor::Progress => CursorIcon::Progress,
Cursor::Wait => CursorIcon::Wait,
Cursor::Cell => CursorIcon::Cell,
Cursor::Crosshair => CursorIcon::Crosshair,
Cursor::Text => CursorIcon::Text,
Cursor::VerticalText => CursorIcon::VerticalText,
Cursor::Alias => CursorIcon::Alias,
Cursor::Copy => CursorIcon::Copy,
Cursor::Move => CursorIcon::Move,
Cursor::NoDrop => CursorIcon::NoDrop,
Cursor::NotAllowed => CursorIcon::NotAllowed,
Cursor::Grab => CursorIcon::Grab,
Cursor::Grabbing => CursorIcon::Grabbing,
Cursor::EResize => CursorIcon::EResize,
Cursor::NResize => CursorIcon::NResize,
Cursor::NeResize => CursorIcon::NeResize,
Cursor::NwResize => CursorIcon::NwResize,
Cursor::SResize => CursorIcon::SResize,
Cursor::SeResize => CursorIcon::SeResize,
Cursor::SwResize => CursorIcon::SwResize,
Cursor::WResize => CursorIcon::WResize,
Cursor::EwResize => CursorIcon::EwResize,
Cursor::NsResize => CursorIcon::NsResize,
Cursor::NeswResize => CursorIcon::NeswResize,
Cursor::NwseResize => CursorIcon::NwseResize,
Cursor::ColResize => CursorIcon::ColResize,
Cursor::RowResize => CursorIcon::RowResize,
Cursor::AllScroll => CursorIcon::AllScroll,
Cursor::ZoomIn => CursorIcon::ZoomIn,
Cursor::ZoomOut => CursorIcon::ZoomOut,
Cursor::Default => CursorIcon::Default,
};
self.window.set_cursor_visible(true);
self.window.set_cursor(icon);
}

fn show_console_message(&self, _: WebView, level: ConsoleLogLevel, message: String) {
if matches!(level, ConsoleLogLevel::Warn | ConsoleLogLevel::Error) {
eprintln!("[página] {message}");
}
}

fn load_web_resource(&self, _: WebView, load: WebResourceLoad) {
let url = load.request().url.clone();
if url.host_str() != Some(HOST) {
return;
}
if url.path().starts_with("/api/") {
self.jobs.borrow_mut().push(Job { url, load, body: None });
self.window.request_redraw();
return;
}
match asset(url.path()) {
Some((ctype, body)) => responder(load, url, StatusCode::OK, ctype, body),
None => responder(load, url, StatusCode::NOT_FOUND, TEXT, b"n\xc3\xa3o encontrado".to_vec()),
}
}

fn show_embedder_control(&self, _: WebView, control: EmbedderControl) {
match control {
EmbedderControl::FilePicker(mut fp) => {
let exts: Vec<String> = fp.filter_patterns().iter().map(|p| extensao(&p.0)).collect();
let mut d = rfd::FileDialog::new();
if !exts.is_empty() {
d = d.add_filter(exts.join(", "), &exts);
}
let paths = if fp.allow_select_multiple() {
d.pick_files().unwrap_or_default()
} else {
d.pick_file().into_iter().collect()
};
if paths.is_empty() {
fp.dismiss();
} else {
fp.select(&paths);
fp.submit();
}
}
EmbedderControl::SimpleDialog(SimpleDialog::Alert(a)) => {
rfd::MessageDialog::new().set_title("Open Fast Report").set_description(a.message()).show();
a.confirm();
}
EmbedderControl::SimpleDialog(SimpleDialog::Confirm(c)) => {
let r = rfd::MessageDialog::new()
.set_title("Open Fast Report")
.set_description(c.message())
.set_buttons(rfd::MessageButtons::OkCancel)
.show();
if matches!(r, rfd::MessageDialogResult::Ok) {
c.confirm();
} else {
c.dismiss();
}
}
// <select> e <input type=color> são desenhados por web/desktop.js
_ => {}
}
}
}
