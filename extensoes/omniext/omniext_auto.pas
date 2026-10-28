// Registro do OmniExt sem instalação: grava as chaves COM no HKCU do usuário
// (não pede administrador) apontando para a DLL na pasta compartilhada.
// Cole no script do relatório, ou traga com uses '\\servidor\omni\omniext_auto.pas'.
const
  OMNIEXT_DLL = '\\servidor\omni\OmniExt.dll';

procedure OmniExtRegistra(Classe, Guid: String);
var sh: Variant; k: String;
begin
  sh := CreateOleObject('WScript.Shell');
  sh.RegWrite('HKCU\Software\Classes\' + Classe + '\CLSID\', Guid);
  k := 'HKCU\Software\Classes\CLSID\' + Guid + '\';
  sh.RegWrite(k, Classe);
  sh.RegWrite(k + 'ProgId\', Classe);
  sh.RegWrite(k + 'InprocServer32\', 'mscoree.dll');
  sh.RegWrite(k + 'InprocServer32\ThreadingModel', 'Both');
  sh.RegWrite(k + 'InprocServer32\Class', Classe);
  sh.RegWrite(k + 'InprocServer32\Assembly', 'OmniExt, Version=1.0.0.0, Culture=neutral, PublicKeyToken=null');
  sh.RegWrite(k + 'InprocServer32\RuntimeVersion', 'v4.0.30319');
  sh.RegWrite(k + 'InprocServer32\CodeBase', 'file:' + StringReplace(OMNIEXT_DLL, '\', '/', [rfReplaceAll]));
end;

// Cria o objeto; na primeira vez na máquina registra e tenta de novo.
function OmniExt(Classe, Guid: String): Variant;
begin
  try
    Result := CreateOleObject(Classe);
  except
    OmniExtRegistra(Classe, Guid);
    Result := CreateOleObject(Classe);
  end;
end;
