---
title: 'Tauri 2로 Mac 앱을 내며 밟은 함정 세 개: 드롭 경로, 샌드박스 흰 화면, 인쇄'
description: Tauri 2로 만든 Markdown 노트 앱을 Mac App Store에 내면서 macOS에서만 만난 함정 세 개. 드롭한
  파일의 경로가 오지 않는 문제, 샌드박스에서 창이 하얗게 뜨는 문제, print()가 너무 일찍 돌아오는 문제와 고친 방법.
pubDate: '2026-12-04'
tags:
- Tauri 2
- macOS
- dragDropEnabled
- 드래그 앤 드롭
- App Sandbox
- network.client
- WKWebView 흰 화면
- 인쇄
- NSPrintOperation
- Weaverlet
heroImage: ./tauri-2-macos-traps/tauri-traps-cover.jpg
heroImages:
- ./tauri-2-macos-traps/tauri-traps-cover-16x9.jpg
- ./tauri-2-macos-traps/tauri-traps-cover-4x3.jpg
- ./tauri-2-macos-traps/tauri-traps-cover-1x1.jpg
---

[Weaverlet](/blog/weaverlet/intro/)은 Tauri 2로 만든 Markdown 노트 앱이다. 화면은 React, 무거운 일은 Rust가 맡는다. 한 달 만에 Mac App Store에 냈는데, 그 사이 시간을 많이 쓴 곳은 기능보다 macOS와 Tauri가 만나는 경계였다. 셋을 골라 적는다. 셋 다 설정 한 줄이나 함수 하나에서 시작했고, 문서만 읽어서는 알 수 없었다.

## 1. 드롭한 파일의 경로가 오지 않는다

TestFlight에서 받은 요청 중에 "Finder에서 파일을 끌어다 놓으면 바로 열렸으면"이 있었다. Tauri에서 드롭한 파일의 경로를 받으려면 창 설정의 `dragDropEnabled`를 켜야 한다. 켜면 Rust 쪽에서 경로가 담긴 드롭 이벤트를 준다.

켜 보니 앱 안의 끌기가 전부 멈췄다. 트리에서 노트를 다른 폴더로 옮기는 것, 편집기에 그림을 끌어 첨부하는 것 모두 HTML5 끌기로 만들었는데 둘 다 반응이 없었다. Tauri 설정 문서에는 이 옵션을 꺼야 HTML5 끌기를 쓸 수 있다고 적혀 있지만 Windows 이야기로만 적혀 있다. 내 앱에서는 macOS에서도 같았다.

그래서 끈 채로 웹 쪽 `drop` 이벤트를 찍어 봤다. `types`는 `["Files"]`이고 파일 이름·크기·내용은 오는데, 경로를 담는 `text/uri-list`는 비어 있었다. 웹뷰는 파일 내용만 넘기고 디스크 위치는 알려 주지 않는다.

원래 계획은 "앱 폴더 밖 파일이면 원본을 열지, 복사할지 묻기"였는데 경로가 없으니 물을 수가 없다. 그래서 놓는 곳에 따라 둘로 나눴다. 창에 놓으면 내용을 받아 지금 보는 폴더에 복사하고 연다. 같은 이름에 같은 내용인 파일이 이미 있으면 복사하지 않고 그 파일을 연다. Dock 아이콘에 놓으면 macOS가 앱에 경로를 직접 넘겨 주니, 원본을 그대로 별도 창에서 연다.

```mermaid
flowchart TD
  A[Finder에서 끌기] --> B{어디에 놓았나}
  B -->|창| C[내용을 받아 지금 폴더로 복사 후 열기]
  B -->|편집기, 그림만| D[노트에 첨부]
  B -->|Dock 아이콘| E{파일인가 폴더인가}
  E -->|파일| F[원본을 별도 창으로]
  E -->|폴더| G[작업 폴더로 열기]
```

Dock 쪽은 Tauri의 `RunEvent::Opened`로 받는다. 앱이 꺼진 상태에서 파일로 켜지면 이 이벤트가 앱 준비보다 먼저 올 수 있어서, 준비가 끝날 때까지 모아 두었다가 연다.

```rust
tauri::RunEvent::Opened { urls } => {
    let paths = urls.iter().filter_map(|u| u.to_file_path().ok());
    if app.try_state::<AppState>().is_some() {
        paths.for_each(|p| open(&p));
    } else {
        lock(&PENDING).extend(paths);
    }
}
```

드롭에는 더 이른 함정도 있었다. 개발 초기에 트리 밖 아무 데나 그림 파일을 떨어뜨리면 앱 화면 전체가 그 그림으로 바뀌었다. 멈춘 것처럼 보였는데, WebKit이 웹뷰를 그 파일 주소로 이동시킨 것이었다. 문서 전체에서 앱 밖 끌기를 기본으로 막고, Tauri 플러그인의 `on_navigation`으로 웹뷰가 앱 주소(`tauri://`)와 `about:` 밖으로 나가지 못하게 했다. 링크나 다른 드롭으로 앱이 밀려나는 일도 같이 막힌다.

편집기도 하나 있었다. CodeMirror는 처리하지 않은 파일 드롭을 받으면 파일을 글자로 읽어 본문에 붙여 버린다. 리뷰에서 잡았다. 문서 단계의 캡처 리스너에서 먼저 가로채고, 그림만 놓았을 때만 편집기 첨부로 넘긴다.

## 2. 샌드박스를 켜면 창이 하얗다

Mac App Store에 내려면 App Sandbox를 켜야 한다. 처음에는 entitlements를 최소로 잡았다. 샌드박스, 사용자가 고른 파일 읽고 쓰기, 보안 북마크 셋이다. 앱은 네트워크를 쓰지 않으니 `network.client`는 뺐다.

그 빌드는 창이 하얗게만 떴다. 통합 로그를 보니 WKWebView의 웹 프로세스가 "permission to communicate with network resources"를 남기고 죽어 있었다. WKWebView는 웹 내용을 별도 프로세스에서 그리는데, 샌드박스 앱에서는 이 프로세스가 살려면 `network.client`가 있어야 했다. 앱이 바깥으로 요청을 하나도 보내지 않아도 그렇다.

```xml
<!-- WKWebView 웹 프로세스가 없으면 크래시해 흰 화면 (앱 자체는 네트워크를 쓰지 않음) -->
<key>com.apple.security.network.client</key>
<true/>
```

권한을 넣어도 외부 로드는 계속 CSP가 막는다. html 미리보기에 넣은 외부 그림이 막히는 것도 확인했다. 이 점검은 정식 인증서가 없던 때라 임시 서명(`APPLE_SIGNING_IDENTITY=-`)으로 샌드박스를 켜고 했다.

## 3. print()가 너무 일찍 돌아온다

인쇄는 화면에 보이는 편집기를 그대로 찍지 않는다. 화면 밖에 읽기 화면을 하나 더 그려 두고, print CSS로 그것만 보이게 해서 찍는다. 다크 모드여도 종이는 흰색이다. 인쇄가 끝나면 그 화면을 치운다.

처음에는 Tauri의 `print()`를 불렀다. 리뷰에서 문제가 나왔다. 이 함수는 인쇄 창이 떠 있는 동안 바로 돌아온다. 그러면 "끝나면 치우기"가 인쇄 창이 뜨자마자 실행되어, 사용자가 인쇄를 누르기 전에 찍을 본문이 사라진다. wry 0.57.1 소스를 보면 이유가 보인다. macOS에서 `NSPrintOperation`을 모달로 띄우되 대리자(delegate)를 `None`으로 넘긴다. 끝났다는 알림을 받을 곳이 없다.

그래서 같은 작업을 직접 돌렸다. WKWebView의 `printOperationWithPrintInfo:`로 작업을 만들고, 대리자를 붙여 끝 알림을 받을 때까지 기다린다.

```rust
let op: Retained<NSPrintOperation> =
    unsafe { msg_send![webview, printOperationWithPrintInfo: &*info] };
op.setShowsPrintPanel(path.is_none());
// 인쇄용 보기의 틀이 비어 있으면 빈 쪽이 나온다
if let Some(view) = op.view() {
    let frame: NSRect = unsafe { msg_send![webview, frame] };
    view.setFrame(frame);
}
KEEP.with(|k| *k.borrow_mut() = Some((delegate.clone(), op.clone())));
unsafe {
    op.runOperationModalForWindow_delegate_didRunSelector_contextInfo(
        window,
        Some(&delegate),
        Some(sel!(printOperationDidRun:success:contextInfo:)),
        std::ptr::null_mut(),
    );
}
```

직접 돌리니 챙길 것이 따라왔다. 끝 알림을 받는 자리가 하나라 두 번 누르면 꼬이므로 한 번에 하나만 받는다. 대리자는 실행 전에 붙잡아 둔다. 알림이 바로 와도 대리자가 살아 있어야 하기 때문이다. 창에 다른 시트(확인 창 등)가 붙어 있으면 작업이 시작되지 않고 알림도 오지 않아서, 그때는 시작하지 않는다. 인쇄용 보기의 틀이 비어 있으면 빈 쪽이 나와서 웹뷰 크기를 넣어 준다. 샌드박스에서는 `com.apple.security.print` 권한도 따로 필요했다.

PDF 내보내기도 같은 함수를 쓴다. 경로를 주면 인쇄 창 없이 그 파일로 저장한다. 오늘 1.0.6에서 시험 노트로 인쇄 창을 다시 열어 봤다. 미리보기에 화면 밖 읽기 화면이 흰 종이로 들어 있다.

![Weaverlet 1.0.6에서 시험 노트의 인쇄 창을 연 화면. 편집 화면은 Markdown 기호가 보이지만, 미리보기에는 화면 밖에 그린 읽기 화면이 흰 종이로 들어 있다](<./tauri-2-macos-traps/tauri-print-sheet.png>)

## 정리

| 함정 | 증상 | 바꾼 것 |
| --- | --- | --- |
| `dragDropEnabled` | 켜면 HTML5 끌기가 멈추고, 끄면 경로가 안 온다 | 창 드롭은 내용 복사, 원본은 Dock 아이콘(`RunEvent::Opened`) |
| `network.client` 없음 | 샌드박스에서 흰 화면 | 권한 추가, 외부 로드는 CSP로 계속 차단 |
| Tauri `print()` | 인쇄 창이 뜨자마자 돌아와 본문을 치움 | `NSPrintOperation`을 대리자와 함께 직접 돌리고 끝까지 대기 |

셋 다 웹 기술로 데스크톱 앱을 만들 때 생기는 틈에서 나왔다. 웹 쪽 API는 경로를 주지 않고, 웹뷰는 별도 프로세스이고, 래퍼 함수는 끝을 알려 주지 않는다. 끌어다 놓기 때는 구현 전에 `dragDropEnabled`를 켜고 끄는 실험부터 했고, 계획을 그 결과에 맞춰 고쳤다. 이 앱을 한 달 만에 낸 과정 전체는 [Weaverlet 제작기](/blog/weaverlet/making-of/)에 적었다.
