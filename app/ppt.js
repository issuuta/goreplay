// 파워포인트가 지금 몇 쪽을 보여 주는지 읽는다(윈도우). 읽지 못하면 화면 비교만으로 동작한다.
const { spawn } = require('child_process');
const PS = pid => `$ErrorActionPreference='Stop';$l='';while($true){if(-not (Get-Process -Id ${pid} -ErrorAction SilentlyContinue)){exit};$o='-';$w=$null;$a=$null;$s=$null;try{$a=[Runtime.InteropServices.Marshal]::GetActiveObject('PowerPoint.Application');$w=$a.SlideShowWindows;if($w.Count -gt 0){$s=$w.Item(1).View;$o=[string]$s.Slide.SlideIndex}}catch{$o='-'};if($o -ne $l){[Console]::Out.WriteLine($o);[Console]::Out.Flush();$l=$o};Start-Sleep -Milliseconds 150}`;
exports.watchPpt = cb => {
  if (process.platform !== 'win32') return { stop() { } }; let p, off = false;
  try { p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(PS(process.pid), 'utf16le').toString('base64')], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return { stop() { } }; }
  let b = ''; p.stdout.on('data', d => { b += d; const l = b.split(/\r?\n/); b = l.pop(); for (const x of l) if (!off) cb(/^\d+$/.test(x) ? +x : null); }); p.on('error', () => { }); p.on('exit', () => off || cb(null)); return { stop() { off = true; try { p.kill(); } catch { } } };
};
