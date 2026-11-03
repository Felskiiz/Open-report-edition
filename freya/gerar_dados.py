# Gera src/dados.rs a partir da Page1 de um .fr3: python3 gerar_dados.py <arquivo.fr3>
import sys, xml.etree.ElementTree as ET
ROT = {'TfrxPageHeader': 'Cabeçalho de página', 'TfrxHeader': 'Cabeçalho', 'TfrxMasterData': 'Dados mestre', 'TfrxReportSummary': 'Resumo do relatório', 'TfrxPageFooter': 'Rodapé de página'}
TIPO = {'TfrxMemoView': 'Memo', 'TfrxPictureView': 'Imagem', 'TfrxShapeView': 'Forma', 'TfrxLineView': 'Linha'}
HAL = {'haLeft': 'L', 'haRight': 'R', 'haCenter': 'C'}
def rs(s): return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'
def f(a, k, d=0.0): return float(a.get(k, d))
page = next(e for e in ET.parse(sys.argv[1]).getroot() if e.get('Name') == 'Page1')
out = ['// Gerado por gerar_dados.py a partir de curva_abc.fr3 (Page1). Não editar à mão.', '',
 "pub struct Obj { pub nome: &'static str, pub tipo: &'static str, pub x: f32, pub y: f32, pub w: f32, pub h: f32, pub texto: &'static str, pub alinh: char, pub negrito: bool, pub fonte: f32, pub moldura: u8, pub fundo: Option<(u8, u8, u8)> }", '',
 "pub struct Banda { pub nome: &'static str, pub rotulo: &'static str, pub ds: &'static str, pub h: f32, pub objs: &'static [Obj] }", '',
 'pub const BANDAS: &[Banda] = &[']
for b in page:
 if b.tag not in ROT: continue
 out.append(f'    Banda {{ nome: {rs(b.get("Name"))}, rotulo: {rs(ROT[b.tag])}, ds: {rs(b.get("DataSetName", ""))}, h: {f(b.attrib, "Height"):.2f}, objs: &[')
 for o in b:
  if o.tag not in TIPO: continue
  a = o.attrib; tipo = TIPO[o.tag]
  txt = a.get('Text', '')
  if tipo == 'Imagem': txt = f"{a.get('DataSetName', '')}.{a.get('DataField', '')}"
  fr = 15 if tipo == 'Forma' else int(a.get('Frame.Typ', '0'))
  c = a.get('Color'); fundo = 'None'
  if c and tipo == 'Memo' and int(c) not in (536870911, 16777215):
   v = int(c) & 0xFFFFFF; fundo = f'Some(({v & 255}, {(v >> 8) & 255}, {v >> 16}))'
  fs = abs(int(a.get('Font.Height', '-11'))) * 0.97
  neg = 'true' if int(a.get('Font.Style', '0')) & 1 else 'false'
  out.append(f'        Obj {{ nome: {rs(a["Name"])}, tipo: {rs(tipo)}, x: {f(a, "Left"):.2f}, y: {f(a, "Top"):.2f}, w: {f(a, "Width"):.2f}, h: {f(a, "Height"):.2f}, texto: {rs(txt)}, alinh: \'{HAL.get(a.get("HAlign", "haLeft"), "L")}\', negrito: {neg}, fonte: {fs:.1f}, moldura: {fr}, fundo: {fundo} }},')
 out.append('    ]},')
out.append('];')
open('src/dados.rs', 'w').write('\n'.join(out) + '\n')
