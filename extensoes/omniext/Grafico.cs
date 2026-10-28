// Gráfico de barras para os relatórios do Omni, chamado do FastScript por COM:
//   lib := CreateOleObject('OmniExt.Grafico');
//   Picture1.Picture.LoadFromFile(lib.Barras('Título', Lista.Text, 1436, 560));
//   Picture1.Picture.LoadFromFile(lib.Html(Memo1.Memo.Text, 960, 540));
// C# 5 de propósito: compila com o csc do .NET Framework que todo Windows tem.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

// Fixa a versão: o registro sem instalação (HKCU) cita "Version=1.0.0.0" no Assembly.
[assembly: AssemblyVersion("1.0.0.0")]

namespace OmniExt
{
 [ComVisible(true)]
 [Guid("6B1F3C2A-8E4D-4F7B-9A15-2C7E0D41B9A3")]
 [ProgId("OmniExt.Grafico")]
 [ClassInterface(ClassInterfaceType.AutoDispatch)]
 public class Grafico
 {
  const int MaxBarras = 15;

  // dados: uma linha "rótulo=valor" por barra (o .Text de um TStringList com Values).
  // Devolve o caminho de um BMP temporário; BMP porque o TPicture do VCL sempre lê.
  public string Barras(string titulo, string dados, int largura, int altura)
  {
   var itens = Le(dados);
   string arq = Path.Combine(Path.GetTempPath(), "omniext_" + Guid.NewGuid().ToString("N") + ".bmp");
   using (var bmp = new Bitmap(largura, altura, PixelFormat.Format24bppRgb))
   using (var g = Graphics.FromImage(bmp))
   {
    Desenha(g, largura, altura, titulo, itens);
    bmp.Save(arq, ImageFormat.Bmp);
   }
   return arq;
  }

  // conteudo: o próprio HTML (começa com '<') ou o caminho de um .html; largura e altura em px CSS.
  // Renderiza com Edge ou Chrome headless em escala 2x; sem eles, cai no WebBrowser (IE11) em 1x.
  public string Html(string conteudo, int largura, int altura)
  {
   string tmp = Path.GetTempPath(), id = "omniext_" + Guid.NewGuid().ToString("N");
   string html = conteudo ?? "";
   if (html.TrimStart().StartsWith("<"))
   {
    html = Path.Combine(tmp, id + ".html");
    File.WriteAllText(html, conteudo, new UTF8Encoding(true));
   }
   string png = Path.Combine(tmp, id + ".png"), bmp = Path.Combine(tmp, id + ".bmp"), perfil = Path.Combine(tmp, id + "_perfil");
   string nav = Navegador();
   if (nav != null)
   {
    var ps = new ProcessStartInfo(nav, string.Format("--headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir=\"{0}\" --force-device-scale-factor=2 --window-size={1},{2} --screenshot=\"{3}\" \"{4}\"", perfil, largura, altura, png, new Uri(html).AbsoluteUri));
    ps.UseShellExecute = false;
    ps.CreateNoWindow = true;
    using (var p = Process.Start(ps)) if (!p.WaitForExit(30000)) p.Kill();
    try { Directory.Delete(perfil, true); } catch { }
   }
   if (File.Exists(png))
   {
    using (var img = Image.FromFile(png))
    using (var b = new Bitmap(img.Width, img.Height, PixelFormat.Format24bppRgb))
    {
     using (var g = Graphics.FromImage(b)) { g.Clear(Color.White); g.DrawImage(img, 0, 0, img.Width, img.Height); }
     b.Save(bmp, ImageFormat.Bmp);
    }
    File.Delete(png);
   }
   else RenderIE(html, largura, altura, bmp);
   if (!File.Exists(bmp)) throw new Exception("Não foi possível renderizar " + html);
   return bmp;
  }

  static string Navegador()
  {
   foreach (var v in new[] { "ProgramFiles(x86)", "ProgramW6432", "ProgramFiles", "LOCALAPPDATA" })
   {
    string raiz = Environment.GetEnvironmentVariable(v);
    if (string.IsNullOrEmpty(raiz)) continue;
    foreach (var exe in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" })
     if (File.Exists(Path.Combine(raiz, exe))) return Path.Combine(raiz, exe);
   }
   return null;
  }

  // O WebBrowser precisa de thread STA com mensagens; o <meta X-UA-Compatible IE=edge> do HTML tira do modo IE7.
  static void RenderIE(string html, int w, int h, string bmp)
  {
   var t = new Thread(() =>
   {
    using (var wb = new WebBrowser())
    {
     wb.ScrollBarsEnabled = false;
     wb.ScriptErrorsSuppressed = true;
     wb.Size = new Size(w, h);
     wb.Navigate(html);
     var fim = DateTime.Now.AddSeconds(20);
     while (wb.ReadyState != WebBrowserReadyState.Complete && DateTime.Now < fim) { Application.DoEvents(); Thread.Sleep(10); }
     using (var b = new Bitmap(w, h, PixelFormat.Format24bppRgb)) { wb.DrawToBitmap(b, new Rectangle(0, 0, w, h)); b.Save(bmp, ImageFormat.Bmp); }
    }
   });
   t.SetApartmentState(ApartmentState.STA);
   t.Start();
   t.Join();
  }

  static List<KeyValuePair<string, double>> Le(string dados)
  {
   var l = new List<KeyValuePair<string, double>>();
   foreach (var linha in (dados ?? "").Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries))
   {
    int i = linha.LastIndexOf('=');
    double v;
    if (i > 0 && double.TryParse(linha.Substring(i + 1).Trim().Replace(',', '.'), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out v))
     l.Add(new KeyValuePair<string, double>(linha.Substring(0, i).Trim(), v));
   }
   l.Sort((a, b) => b.Value.CompareTo(a.Value));
   if (l.Count > MaxBarras)
   {
    double resto = 0;
    for (int i = MaxBarras - 1; i < l.Count; i++) resto += l[i].Value;
    l.RemoveRange(MaxBarras - 1, l.Count - MaxBarras + 1);
    l.Add(new KeyValuePair<string, double>("Outros", resto));
   }
   return l;
  }

  static void Desenha(Graphics g, int w, int h, string titulo, List<KeyValuePair<string, double>> itens)
  {
   g.SmoothingMode = SmoothingMode.AntiAlias;
   g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
   g.Clear(Color.White);
   float esc = h / 560f;
   using (var fTit = new Font("Segoe UI", 15 * esc, FontStyle.Bold, GraphicsUnit.Pixel))
   using (var fTxt = new Font("Segoe UI", 12 * esc, GraphicsUnit.Pixel))
   using (var barra = new SolidBrush(Color.FromArgb(46, 108, 170)))
   using (var texto = new SolidBrush(Color.FromArgb(40, 40, 40)))
   using (var grade = new Pen(Color.FromArgb(225, 225, 225), 1))
   {
    float m = 16 * esc;
    g.DrawString(titulo ?? "", fTit, texto, m, m);
    float topo = m * 2 + fTit.Height;
    if (itens.Count == 0) { g.DrawString("Sem dados", fTxt, texto, m, topo); return; }
    float rot = 0;
    foreach (var it in itens) rot = Math.Max(rot, g.MeasureString(it.Key, fTxt).Width);
    rot = Math.Min(rot, w * 0.35f);
    float x0 = m + rot + 8 * esc, x1 = w - m - 50 * esc;
    float passo = (h - topo - m) / itens.Count, alt = passo * 0.7f;
    double max = 0;
    foreach (var it in itens) max = Math.Max(max, it.Value);
    if (max <= 0) max = 1;
    for (int k = 1; k <= 4; k++) { float gx = x0 + (x1 - x0) * k / 4; g.DrawLine(grade, gx, topo, gx, h - m); }
    var dir = new StringFormat { Alignment = StringAlignment.Far, LineAlignment = StringAlignment.Center, Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.NoWrap };
    var esq = new StringFormat { LineAlignment = StringAlignment.Center };
    for (int i = 0; i < itens.Count; i++)
    {
     float y = topo + passo * i, cy = y + passo / 2;
     float bw = (float)((x1 - x0) * itens[i].Value / max);
     g.DrawString(itens[i].Key, fTxt, texto, new RectangleF(m, y, rot, passo), dir);
     g.FillRectangle(barra, x0, cy - alt / 2, Math.Max(bw, 1), alt);
     g.DrawString(itens[i].Value.ToString("0.##"), fTxt, texto, new RectangleF(x0 + bw + 4 * esc, y, 60 * esc, passo), esq);
    }
   }
  }
 }
}
