---
title: 'Three traps I hit shipping a Mac app with Tauri 2: drop paths, a blank sandboxed
  window, printing'
description: Three macOS-only traps I met while shipping a Tauri 2 Markdown note app
  to the Mac App Store. Dropped files arrive without a path, the sandboxed window
  goes blank, and print() returns too early. How I fixed each one.
pubDate: '2026-12-04'
tags:
- Tauri 2
- macOS
- dragDropEnabled
- drag and drop
- App Sandbox
- network.client
- WKWebView blank window
- printing
- NSPrintOperation
- Weaverlet
heroImage: ../blog/tauri-2-macos-traps/tauri-traps-cover-en.jpg
heroImages:
- ../blog/tauri-2-macos-traps/tauri-traps-cover-en-16x9.jpg
- ../blog/tauri-2-macos-traps/tauri-traps-cover-en-4x3.jpg
- ../blog/tauri-2-macos-traps/tauri-traps-cover-en-1x1.jpg
---

[Weaverlet](/en/blog/weaverlet/intro/) is a Markdown note app I built with Tauri 2. React draws the screen and Rust does the heavy work. I shipped it to the Mac App Store in a month, and much of that time went not into features but into the border where macOS meets Tauri. Here are three of those spots. Each started from one setting or one function, and none of them could be worked out from the docs alone.

## 1. Dropped files arrive without a path

One request from TestFlight was "let me drag a file from Finder and have it open right away". In Tauri, to get the path of a dropped file you turn on `dragDropEnabled` in the window config. With it on, the Rust side gets drop events that carry the paths.

When I turned it on, every drag inside the app stopped. Moving notes between folders in the tree and dragging images into the editor as attachments were both built on HTML5 drag and drop, and both stopped responding. The Tauri config docs say this option has to be off to use HTML5 drag and drop, but they say it about Windows only. In my app, macOS behaved the same way.

So I left it off and logged the web-side `drop` event. `types` was `["Files"]`, and the file name, size and contents came through, but `text/uri-list`, which would hold the path, was empty. The webview hands over the contents of a file, not where it lives on disk.

The original plan was "if the file is outside the app's folder, ask whether to open the original or copy it". Without a path there is nothing to ask about. So I split the behavior by where the file lands. Dropped on the window, the app takes the contents, copies them into the folder you are viewing, and opens the copy. If a file with the same name and the same contents is already there, it opens that file instead of copying. Dropped on the Dock icon, macOS hands the path straight to the app, so the original opens as is in a separate window.

```mermaid
flowchart TD
  A[Drag from Finder] --> B{Where was it dropped?}
  B -->|Window| C[Copy contents into the current folder and open]
  B -->|Editor, images only| D[Attach to the note]
  B -->|Dock icon| E{File or folder?}
  E -->|File| F[Open the original in a separate window]
  E -->|Folder| G[Open as the working folder]
```

The Dock side arrives as Tauri's `RunEvent::Opened`. When a file launches the app from a closed state, this event can come before the app is ready, so the paths are held until setup finishes and then opened.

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

Dropping had an earlier trap too. Early in development, dropping an image anywhere outside the tree replaced the whole app with that image. It looked frozen, but WebKit had navigated the webview to the file. I made the document refuse outside drags by default, and used `on_navigation` in a Tauri plugin so the webview cannot leave the app address (`tauri://`) and `about:`. That also stops links or other drops from pushing the app off screen.

The editor had one more. When CodeMirror gets a file drop that nobody handled, it reads the file as text and pastes it into the note. A review caught this. A capture-phase listener on the document now intercepts first, and only passes the drop to the editor's attachment code when every file is an image.

## 2. With the sandbox on, the window is blank

To ship on the Mac App Store, App Sandbox has to be on. I started with the smallest set of entitlements: the sandbox, read and write for files the user picks, and security-scoped bookmarks. The app makes no network requests, so I left out `network.client`.

That build showed only a white window. The unified log showed the WKWebView web process dying with "permission to communicate with network resources". WKWebView draws web content in a separate process, and in a sandboxed app that process needed `network.client` to stay alive, even though the app itself never sends a request.

```xml
<!-- WKWebView 웹 프로세스가 없으면 크래시해 흰 화면 (앱 자체는 네트워크를 쓰지 않음) -->
<key>com.apple.security.network.client</key>
<true/>
```

(The comment says: without it the WKWebView web process crashes and the window is blank; the app itself does not use the network.)

With the entitlement in place, the CSP still blocks outside loads. I checked that an outside image in the html preview stays blocked. I had no proper signing certificate yet, so this check ran with the sandbox on under ad-hoc signing (`APPLE_SIGNING_IDENTITY=-`).

## 3. print() returns too early

Printing does not capture the editor as shown on screen. The app draws a second reading view off screen, uses print CSS to show only that, and prints it. The paper is white even in dark mode. When printing ends, that view is removed.

At first I called Tauri's `print()`. A review found the problem. The function returns right away while the print dialog is still open. So "remove when done" ran as soon as the dialog appeared, and the page to print was gone before the user pressed Print. The wry 0.57.1 source shows why. On macOS it runs `NSPrintOperation` as a modal but passes `None` as the delegate. There is nowhere to receive the "finished" notice.

So I ran the same operation myself. I create it with WKWebView's `printOperationWithPrintInfo:`, attach a delegate, and wait until the finish notice arrives.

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

(The comment in the code says: if the print view's frame is empty, you get blank pages.)

Running it myself brought more to handle. There is only one slot for the finish notice, so pressing twice would tangle it; the app takes one job at a time. The delegate is held before the run starts, because it has to be alive even if the notice comes at once. If another sheet (such as a confirm dialog) is attached to the window, the operation does not start and no notice comes, so in that case the app does not start it. If the print view's frame is empty you get blank pages, so the webview's size is set on it. In the sandbox, the `com.apple.security.print` entitlement was also needed.

PDF export uses the same function. Given a path, it saves to that file without the print dialog. Today I opened the print dialog again on a test note in 1.0.6. The preview holds the off-screen reading view on white paper.

![The print dialog for a test note in Weaverlet 1.0.6 (Korean UI). The editor shows Markdown symbols, but the preview holds the reading view drawn off screen, on white paper](<../blog/tauri-2-macos-traps/tauri-print-sheet.png>)

## Summary

| Trap | Symptom | What I changed |
| --- | --- | --- |
| `dragDropEnabled` | On: HTML5 drags stop. Off: no path arrives | Window drops copy the contents, originals open via the Dock icon (`RunEvent::Opened`) |
| No `network.client` | Blank window in the sandbox | Added the entitlement, CSP still blocks outside loads |
| Tauri `print()` | Returns as soon as the dialog opens and removes the page | Run `NSPrintOperation` myself with a delegate and wait for the end |

All three came from the gaps you get when building a desktop app with web technology. The web API does not give paths, the webview is a separate process, and the wrapper function does not tell you when it is done. For drag and drop, I ran an experiment of turning `dragDropEnabled` on and off before building anything, and changed the plan to fit the result. The whole story of shipping this app in a month is in [the Weaverlet making-of](/en/blog/weaverlet/making-of/).
