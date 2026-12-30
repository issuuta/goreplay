// 화면 글. 한국어와 영어.
const KO = {
  tag: '발표 화면 되돌려 보기', other: 'English',
  pickRole: '이 PC로 무엇을 합니까?', roleHost: '이 PC에서 발표합니다', roleHostSub: '슬라이드를 다른 PC로 보냅니다', roleView: '발표 화면을 봅니다', roleViewSub: '같은 네트워크의 발표를 찾아 봅니다',
  finding: '같은 네트워크에서 발표를 찾는 중입니다', none: '아직 찾은 발표가 없습니다. 발표 PC에서 GoReplay 앱을 먼저 켭니다.', typeAddr: '직접 주소 넣기', addrPh: '예: 192.168.0.12:8686', open: '열기', home: '처음으로',
  // 보는 쪽
  enter: '발표 화면 보기', codeAsk: '발표 PC 화면에 보이는 여섯 자리 코드를 넣습니다.', join: '들어가기', badCode: '코드가 다릅니다. 발표 PC의 코드를 다시 확인합니다.', slow: '여러 번 틀렸습니다. {n}초 뒤에 다시 넣습니다.', kicked: '발표 PC에서 코드를 바꿨습니다. 새 코드를 넣습니다.', cantReach: '발표 PC에 닿지 않습니다. 두 PC가 같은 네트워크인지 확인합니다.',
  reel: '발표 시간 막대',
  sLive: '라이브', sPause: '일시정지', sPlay: '되돌려 보는 중', sSlow: '느리게 보는 중', sCover: '가림', sWait: '기다리는 중', sOff: '연결 끊김',
  dLive: '발표와 {n}초 차이', dLive0: '발표 화면 그대로', dBack: '발표보다 {n} 뒤', dCover: '발표자가 화면을 잠시 가렸습니다', dWait: '발표가 시작되면 여기에 나타납니다', dOff: '다시 연결하고 있습니다',
  now: '지금', page: '장면 {n}', empty: '발표가 시작되면 페이지마다 한 칸씩 쌓입니다', sec: '{n}초', min: '{m}분 {s}초', pip: '지금 발표 화면. 누르면 라이브로 돌아갑니다', loading: '불러오는 중',
  times: '배', sSeek: '찾는 중',
  // 설정과 연결
  sets: '설정', lang: '언어', today: '오늘 {h}', delAll: '모두 지우기', delAuto: '자동 연결 지우기', cut: '끊기', cutAll: '모두 끊기', leave: '연결 끊기', leaveS: '한 번 더 누르면 끊습니다', newCodeK: '한 번 더 누르면 바꿉니다',
  allow: '자동 연결 허용', allowS: '한 번 코드로 연결한 장비는 다음부터 코드 없이 들어옵니다', devsT: '자동으로 연결되는 장비', devs0: '아직 없습니다. 코드로 한 번 연결하면 여기에 기억합니다.', endHost: '처음 화면으로', endHostS: '보내기를 끝내고 보는 사람의 연결을 끊습니다', joinedN: '{n} 연결됨', byAuto: '자동 연결', byCode: '코드로 연결',
  autoJ: '켜면 자동으로 연결', autoJS: '전에 연결한 발표 PC가 같은 네트워크에 있으면 코드 없이 들어갑니다', pairsT: '기억한 발표 PC', pairs0: '아직 없습니다. 코드로 한 번 연결하면 여기에 기억합니다.', keepH: '이 발표 PC에 자동 연결', keepHS: '두 앱을 껐다 켜도 코드 없이 다시 연결합니다', keepOff: '발표 PC에서 자동 연결을 꺼 두었습니다', hostPc: '발표 PC', autoing: '전에 연결한 발표 PC를 찾는 중입니다. 찾으면 바로 연결합니다.', keptTag: '자동 연결', cutBy: '발표 PC에서 연결을 끊었습니다. 다시 보려면 코드를 넣습니다.', cutMe: '연결을 끊었습니다. 다시 보려면 코드를 넣습니다.',
  upT: '새 버전 {v}이 있습니다', upS: '업데이트하면 앱이 잠깐 꺼졌다가 다시 켜집니다. 설정과 기억한 장비는 그대로입니다.', upGo: '업데이트', upLater: '나중에', upWait: '받는 중 {n}%', upFail: '업데이트하지 못했습니다. 인터넷을 확인한 뒤 다시 누릅니다.', upPage: '받는 페이지를 열었습니다', upRun: '설치하는 중입니다. 앱이 다시 켜집니다.',
  fx: '되감을 때 화면 효과', fxS: '돌리는 동안 화면을 흑백으로 어둡게 합니다', again2: '발표 앱이 다시 켜졌습니다. 새 코드를 넣습니다.',
  keys: '단축키', h_keys: '단축키 보이기. Alt를 누르고 있어도 보입니다', kh_num: '장면 번호로 이동', kh_tap: '연속 누름 2x 4x 8x', kh_esc: '전체 화면 끝내기, 라이브',
  split: '긴 영상 나누기', splitS: '한 장면의 영상이 길어지면 목록을 6-1, 6-2로 나눕니다', mins: '{n}분마다', noSplit: '나누지 않기', fold: '{n}칸을 하나로 접기', unfold: '{n}칸으로 펼치기',
  out: '출력', outOn: '출력 끄기 {n}', h_out: '다른 모니터에 화면만 띄우기', h_outOff: '출력 화면 끄기', outT: '출력 모니터', outS: '고른 모니터에는 화면만 나오고, 단추는 이 모니터에 남습니다', outOne: '모니터를 하나 더 연결하면 화면만 따로 띄울 수 있습니다', outNums: '번호 보기', outN: '모니터 {n}', outHere: '지금 이 창이 있는 모니터', outPick: '출력할 모니터를 고릅니다', outGone: '출력 모니터가 빠져서 출력을 껐습니다', outSame: '이 창을 출력 모니터로 옮겨서 출력을 껐습니다', outFx: '출력에도 되감기 효과', outFxS: '끄면 출력 모니터에는 4x와 흑백 효과 없이 화면만 나옵니다', outWeb: '새 창을 다른 모니터로 옮기고 두 번 누르면 전체 화면이 됩니다', outOpen: '출력 창 열기', outOff: '끄기', outMove: '새 창을 다른 모니터로 옮기고 두 번 누릅니다', outNo: '출력 창을 열지 못했습니다. 브라우저의 팝업 허용을 확인합니다',
  learn: '컨트롤러 단추 맞추기', learnS: '노브와 단추가 다르게 움직일 때, 차례로 눌러 맞춥니다', learnB: '맞추기', dial: '노브', dialS: '좌우로 끌면 되감고 빨리 감습니다. 놓으면 멈춥니다', noScene: '{n}번 장면이 없습니다',
  knGap: '0 근처 여유', knGapS: '이 칸 수 안에서는 0으로 봅니다', knStep: '배속이 오르는 칸', knStepS: '이만큼 더 돌릴 때마다 2, 4, 8배로 오릅니다',
  // 조작 단추: k_ 짧은 이름, h_ 풀어 쓴 이름
  k_stop: '라이브', k_pause: '일시정지', k_play: '플레이', k_wb: '되감기', k_wf: '빨리 감기', k_slow: '느리게', k_mark: '북마크', k_prev: '앞 장면', k_next: '뒤 장면', k_mon: '라이브 창', k_knob: '컨트롤러', k_full: '전체 화면',
  h_stop: '라이브로 돌아가기', h_pause: '일시정지', h_play: '여기부터 플레이', h_wb: '되감기. 연속으로 두 번 2배, 세 번 4배, 네 번 8배', h_wf: '빨리 감기. 연속으로 두 번 2배, 세 번 4배, 네 번 8배', h_slow: '느리게 보기. ½배, ¼배', h_mark: '이 장면을 북마크에 남기기', h_prev: '앞 장면', h_next: '뒤 장면', h_mon: '되돌려 볼 때 라이브 화면 함께 보기', h_knob: '볼륨 노브와 미디어 단추로 조작하기', h_full: '전체 화면. Esc로 나가기',
  knobT: '컨트롤러 단추 맞추기', knobS: '노브나 단추를 움직이면 맡은 일에 불이 켜집니다. 바꾸려면 줄을 누르고 장치를 움직입니다.', knobAsk: '지금 장치에서 “{n}”에 쓸 것을 움직입니다', knobWait: '기다리는 중', knobSeq: '차례로 맞추기', knobDef: '기본값', knobOn: '이 창을 쓰는 동안 볼륨 키가 노브로 쓰입니다', knobWeb: '브라우저에서는 윈도우 볼륨도 함께 바뀔 수 있습니다. GoReplay 앱에서는 바뀌지 않습니다.',
  kn_stop: '라이브로', kn_pause: '일시정지', kn_play: '플레이', kn_back: '노브 왼쪽: 되감기', kn_fwd: '노브 오른쪽: 빨리 감기', kn_press: '노브 누르기: 0으로, 그 장면에 멈춤',
  key_AudioVolumeUp: '볼륨 올림', key_AudioVolumeDown: '볼륨 내림', key_AudioVolumeMute: '음소거', key_MediaPlayPause: '재생·일시정지', key_MediaStop: '정지', key_MediaTrackNext: '다음 곡', key_MediaTrackPrevious: '이전 곡', key_MediaPlay: '재생', key_MediaPause: '일시정지 키',
  mark: '북마크',
  // 발표 쪽
  hOn: '보내는 중', hWait: '발표 화면을 기다리는 중', hCover: '가리는 중', hNone: '보낼 화면이 없습니다',
  hdOn: '{s}', hdAuto: '파워포인트 슬라이드 쇼를 시작하면(F5) 저절로 보냅니다', hdCover: '보는 PC에는 마지막 화면이 그대로 있고, 새 화면은 녹화되지 않습니다', hdNone: '아래에서 보낼 화면을 고릅니다', hdEnd: '고른 창이 닫혔습니다. 다시 고릅니다.',
  srcAuto: '슬라이드 쇼 자동', srcPick: '창·화면 고르기', cover: '가리기', uncover: '다시 보내기',
  pickT: '보낼 창이나 화면을 고릅니다', pickS: '창을 고르면 그 창만 보냅니다. 전체 화면을 고르면 알림이나 다른 창도 함께 보입니다.', wins: '창', screens: '전체 화면', again: '목록 새로 고치기', close: '닫기', noWin: '열린 창이 없습니다.',
  addrT: '보는 PC의 브라우저에 넣는 주소', codeT: '코드', newCode: '코드 바꾸기', newCodeS: '지금 보는 사람의 연결도 끊깁니다', others: '다른 주소', noNet: '네트워크 연결이 없습니다. 와이파이나 랜선을 확인합니다.',
  viewers: '보는 PC', viewers0: '아직 없습니다', vLive: '라이브', vPause: '일시정지', vPlay: '되돌려 보는 중',
  taken: '발표 기록', recLen: '녹화 {n}', keepT: '녹화 보관', k10: '최근 10분', k30: '최근 30분', k60: '최근 1시간', k0: '끝날 때까지', saveRec: '녹화 저장', noRec: '이 PC에서는 녹화를 할 수 없어 페이지 그림만 남깁니다', newSes: '새 발표 시작', saveAll: 'PDF로 저장', del: '이 페이지 지우기', memo: '저장하지 않은 기록은 앱을 끄면 지워집니다', saved: '저장했습니다', saving: '저장하는 중입니다', clearAll: '모두 지우기', sure: '한 번 더 누르면 지웁니다', autoSrc: '파워포인트 슬라이드 쇼', scr: '화면 {n}', qr: '휴대폰으로 볼 때',
};
const EN = {
  tag: 'Rewind a live presentation', other: '한국어',
  pickRole: 'What is this PC for?', roleHost: 'Present from this PC', roleHostSub: 'Sends your slides to other PCs', roleView: 'Watch a presentation', roleViewSub: 'Finds presentations on this network',
  finding: 'Looking for presentations on this network', none: 'Nothing found yet. Open GoReplay on the presenting PC first.', typeAddr: 'Enter an address', addrPh: 'e.g. 192.168.0.12:8686', open: 'Open', home: 'Start over',
  enter: 'Watch the presentation', codeAsk: 'Enter the six-digit code shown on the presenting PC.', join: 'Join', badCode: 'That code doesn’t match. Check the presenting PC.', slow: 'Too many tries. Try again in {n} seconds.', kicked: 'The presenter changed the code. Enter the new one.', cantReach: 'Can’t reach the presenting PC. Check that both PCs are on the same network.',
  reel: 'Presentation timeline',
  sLive: 'Live', sPause: 'Paused', sPlay: 'Replay', sSlow: 'Slow replay', sCover: 'Covered', sWait: 'Waiting', sOff: 'Disconnected',
  dLive: '{n} s behind the presenter', dLive0: 'Mirroring', dBack: '{n} behind live', dCover: 'The presenter has covered the screen', dWait: 'The presentation will appear here', dOff: 'Reconnecting',
  now: 'Now', page: 'Scene {n}', empty: 'Each page adds a frame here once the presentation starts', sec: '{n} s', min: '{m} min {s} s', pip: 'Live picture. Click to go live', loading: 'Loading',
  times: '×', sSeek: 'Searching',
  sets: 'Settings', lang: 'Language', today: 'Today {h}', delAll: 'Remove all', delAuto: 'Remove', cut: 'Disconnect', cutAll: 'Disconnect all', leave: 'Disconnect', leaveS: 'Press again to disconnect', newCodeK: 'Press again to change',
  allow: 'Allow automatic connection', allowS: 'A device that joined once with the code comes back without it', devsT: 'Devices that connect automatically', devs0: 'None yet. A device is remembered after it joins with the code.', endHost: 'Back to start', endHostS: 'Stops sending and disconnects viewers', joinedN: '{n} connected', byAuto: 'Automatic', byCode: 'With the code',
  autoJ: 'Connect automatically at launch', autoJS: 'Joins a presenting PC you used before on the same network, without the code', pairsT: 'Remembered presenting PCs', pairs0: 'None yet. A PC is remembered after you join with its code.', keepH: 'Connect to this PC automatically', keepHS: 'Reconnects without the code after either app restarts', keepOff: 'The presenting PC has turned automatic connection off', hostPc: 'Presenting PC', autoing: 'Looking for a presenting PC you used before. It connects as soon as it is found.', keptTag: 'Automatic', cutBy: 'The presenting PC disconnected you. Enter the code to watch again.', cutMe: 'Disconnected. Enter the code to watch again.',
  upT: 'Version {v} is available', upS: 'The app closes briefly and opens again. Your settings and remembered devices stay.', upGo: 'Update', upLater: 'Later', upWait: 'Downloading {n}%', upFail: 'The update didn’t work. Check the internet and try again.', upPage: 'Opened the download page', upRun: 'Installing. The app will open again.',
  fx: 'Picture effect while winding', fxS: 'The picture turns dark and grey while you wind', again2: 'The presenting app restarted. Enter the new code.',
  keys: 'Shortcuts', h_keys: 'Show shortcuts. Holding Alt shows them too', kh_num: 'Go to scene number', kh_tap: 'Tap again 2x 4x 8x', kh_esc: 'Leave full screen, live',
  split: 'Split long video', splitS: 'When video runs long on one scene, the list shows 6-1, 6-2. The recording stays in one piece', mins: 'Every {n} min', noSplit: 'Don’t split', fold: 'Fold {n} parts into one', unfold: 'Show {n} parts',
  out: 'Output', outOn: 'Output off {n}', h_out: 'Show only the picture on another monitor', h_outOff: 'Turn the output off', outT: 'Output monitor', outS: 'The chosen monitor shows only the picture. The controls stay on this one', outOne: 'Connect a second monitor to show only the picture there', outNums: 'Show numbers', outN: 'Monitor {n}', outHere: 'this window is here', outPick: 'Choose the output monitor', outGone: 'The output monitor was unplugged, so output is off', outSame: 'This window moved to the output monitor, so output is off', outFx: 'Winding effect on the output', outFxS: 'Off shows the plain picture, with no 4x and no grey', outWeb: 'Move the new window to another monitor and double-click it for full screen', outOpen: 'Open output window', outOff: 'Turn off', outMove: 'Move the new window to another monitor and double-click it', outNo: 'The output window didn’t open. Check that pop-ups are allowed',
  learn: 'Match controller buttons', learnS: 'If the knob or keys do the wrong thing, press them in order', learnB: 'Match', dial: 'Knob', dialS: 'Drag sideways to rewind or go forward. Let go to stop', noScene: 'There is no scene {n}',
  knGap: 'Slack around zero', knGapS: 'Within this many clicks the knob counts as zero', knStep: 'Clicks per speed step', knStepS: 'Each step raises the speed to 2, 4, then 8×',
  k_stop: 'Live', k_pause: 'Pause', k_play: 'Play', k_wb: 'Rewind', k_wf: 'Forward', k_slow: 'Slow', k_mark: 'Mark', k_prev: 'Previous', k_next: 'Next', k_mon: 'Live box', k_knob: 'Controller', k_full: 'Full',
  h_stop: 'Back to live', h_pause: 'Pause', h_play: 'Play from here', h_wb: 'Rewind. Tap twice for 2×, three times for 4×, four for 8×', h_wf: 'Forward. Tap twice for 2×, three times for 4×, four for 8×', h_slow: 'Slow motion, ½ or ¼', h_mark: 'Bookmark this scene', h_prev: 'Previous scene', h_next: 'Next scene', h_mon: 'Show the live picture while replaying', h_knob: 'Use a volume knob and media keys', h_full: 'Full screen. Esc to leave',
  knobT: 'Match controller buttons', knobS: 'Move the knob or press a button to see what it does. To change one, click a row, then move the control.', knobAsk: 'Now move the control you want for “{n}”', knobWait: 'Waiting', knobSeq: 'Match in order', knobDef: 'Defaults', knobOn: 'Volume keys act as the knob while this window is in use', knobWeb: 'In a browser the Windows volume may change too. In the GoReplay app it doesn’t.',
  kn_stop: 'Back to live', kn_pause: 'Pause', kn_play: 'Play', kn_back: 'Knob left: rewind', kn_fwd: 'Knob right: forward', kn_press: 'Knob press: back to zero, stop there',
  key_AudioVolumeUp: 'Volume up', key_AudioVolumeDown: 'Volume down', key_AudioVolumeMute: 'Mute', key_MediaPlayPause: 'Play/Pause', key_MediaStop: 'Stop', key_MediaTrackNext: 'Next track', key_MediaTrackPrevious: 'Previous track', key_MediaPlay: 'Play', key_MediaPause: 'Pause key',
  mark: 'Bookmark',
  hOn: 'Sending', hWait: 'Waiting for slides', hCover: 'Covered', hNone: 'Nothing to send',
  hdOn: '{s}', hdAuto: 'Starts by itself when a PowerPoint slide show opens (F5)', hdCover: 'Viewers keep the last picture. Nothing new is captured.', hdNone: 'Choose what to send below', hdEnd: 'That window closed. Choose another.',
  srcAuto: 'Auto slide show', srcPick: 'Choose a window', cover: 'Cover', uncover: 'Send again',
  pickT: 'Choose a window or screen to send', pickS: 'A window sends only that window. A full screen also shows notifications and anything else on it.', wins: 'Windows', screens: 'Full screens', again: 'Refresh', close: 'Close', noWin: 'No open windows.',
  addrT: 'Type this address in the viewer’s browser', codeT: 'Code', newCode: 'Change code', newCodeS: 'This also disconnects current viewers', others: 'Other addresses', noNet: 'No network connection. Check Wi-Fi or the cable.',
  viewers: 'Viewers', viewers0: 'Nobody yet', vLive: 'Live', vPause: 'Paused', vPlay: 'Replaying',
  taken: 'This presentation', recLen: '{n} recorded', keepT: 'Keep recording', k10: 'Last 10 min', k30: 'Last 30 min', k60: 'Last hour', k0: 'Until the end', saveRec: 'Save recording', noRec: 'This PC cannot record, so only page pictures are kept', newSes: 'Start a new presentation', saveAll: 'Save as PDF', del: 'Delete this page', memo: 'Anything you don’t save is erased when you close the app', saved: 'Saved', saving: 'Saving', clearAll: 'Delete all', sure: 'Press again to delete', autoSrc: 'PowerPoint slide show', scr: 'Screen {n}', qr: 'To watch on a phone',
};
let lang = 'ko';
try { lang = localStorage.getItem('gbp-lang') || (/^ko/.test(navigator.language) ? 'ko' : 'en'); } catch { }
const hooks = new Set();
export const getLang = () => lang;
export const setLang = l => { lang = l; try { localStorage.setItem('gbp-lang', l); } catch { } document.documentElement.lang = l; hooks.forEach(f => f()); };
export const onLang = f => { hooks.add(f); };
export const t = (k, v) => { let s = (lang === 'ko' ? KO : EN)[k] ?? k; if (v) for (const a in v) s = s.replace(`{${a}}`, () => v[a]); return s; };
if (typeof document !== 'undefined') document.documentElement.lang = lang;
export const span = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? t('sec', { n: s }) : t('min', { m: Math.floor(s / 60), s: s % 60 }); };
export const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return (h ? h + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
