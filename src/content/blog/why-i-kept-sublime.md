---
title: Why I Kept Sublime
excerpt: "I built a Linux port of Kiri with a terminal and live preview, then went back to Sublime Text."
publishDate: '2026-12-29'
updatedDate: '2026-12-29'
tags:
  - Linux
  - Tauri
  - AI Tools
seo:
  pageType: article
  image:
    src: '/media/blog/i-ported-kiri-and-kept-sublime/images/first-appimage-markdown.png'
    alt: Kiri on Linux showing a Markdown editor and rendered preview side by side
---

The last build of my Linux port of Kiri could open a five-million-line log, run a shell script, and show a web page beside the code that made it.

Six Rust tests passed. The whole thing fit in an 81 MB AppImage.

Sublime was still better for me. I asked the agent to delete the project.

## It started with a GitHub link

[Kiri](https://github.com/ErikHellman/kiri) is a Mac editor that treats the files around your code as worth opening.

- A CSV can be a table.
- A Markdown file can be something you read.
- A log can be big enough that you'd think twice before double-clicking it.

I use Linux, so I sent the repo to a coding agent and asked if it could get anything running.

Some of the Swift code did run. We got far enough to exercise the core libraries and build a GTK demo, and the Linux test run got down to one failure out of 641.

The Mac interface was a separate job. We made an HTML mockup, and once I could click through it, asking for a desktop version felt like the obvious next message.

![The Swift and GTK demo running on Linux.](/media/blog/i-ported-kiri-and-kept-sublime/images/gtk-demo.png)

![The HTML editor prototype with sample data.](/media/blog/i-ported-kiri-and-kept-sublime/images/html-prototype.png)

## The first desktop build

I told the agent to pick the stack. I cared about how it ran, and I wanted something I could launch.

It picked Tauri, Rust, and TypeScript with CodeMirror. Rust handled files and search. CodeMirror handled editing.

The first build took long enough that I stopped to ask why we were using Docker.

My machine already had the tools. The older Ubuntu container had a purpose for packaging a release, but we'd brought it into the experiment before checking what was already installed.

![The first Linux AppImage showing a split Markdown editor and preview.](/media/blog/i-ported-kiri-and-kept-sublime/images/first-appimage-markdown.png)

## I gave an example and got a roadmap

I leave Sublime open all day.

- If I'm in a meeting, that's where the rough notes go.
- If I'm filling in a form and want to draft an answer first, I type it there.
- Same for brainstorming, a quick edit, or something I copied and need to paste somewhere for a minute.

I probably have twenty or thirty tabs across two windows right now. A lot of them are untitled.

I don't save every scrap, because naming it and picking a folder would interrupt whatever I was doing.

I can close the window and come back to the same mess later. Usually that's exactly what I want.

Windows has Notepad, and Linux has its own text editors.

I still reach for Sublime out of habit. I've set it up with a simple theme I like, and it feels like my own scratchpad.

The port restored unsaved notes after a forced close. That was a good result, and somehow it turned into a discussion about replacing Sublime for my notes.

I got annoyed. I'd given one example of how I use an editor.

Then I asked for the rest of Kiri. Looking at the list cured me of that pretty quickly. Did I want to maintain PDF annotation? A certificate viewer? Office previews? I'd opened the repo because a few things looked handy.

## What we cut and what we added

So we made the app smaller. Out went PDF, audio, video, archives, SSH editing, hex view, and Mermaid.

In went a terminal and a Run button. The browser idea ended up as a pane for an HTML file or a local server.

The part I wanted was simple enough to describe with my hands on the keyboard.

Open a file, press F5, and see what it does.

## What worked in testing

That build worked on a virtual display.

- A shell script ran in the terminal.
- An HTML file loaded its stylesheet and ran its JavaScript.
- We started a server in the terminal and opened it in the preview.

The first Run could echo the command twice even though it executed once.

We also never measured how the final build felt to type in on my actual desktop.

The tests told us it could do the new things. I was the one who had to decide if I wanted to spend my day in it.

![Screenshots from the final AppImage tests, including running a shell script, the integrated terminal, the HTML file preview, and the localhost preview.](/media/blog/i-ported-kiri-and-kept-sublime/images/final-build-tests.png)

*The final AppImage running on the virtual test display.*

## What we built

The first AppImage had tabs, multiple cursors, find and replace, folder search, and recovery for unsaved notes. It showed Git changes and blame, rendered Markdown and CSV, and had a separate viewer for large logs.

We tested jumping around a five-million-line log, searching it, and following new lines as they arrived. The first build also had PDF, image, archive, and hex viewers.

The second AppImage kept the editor, Git views, Markdown and CSV previews, image viewing, and the large-log viewer.

It added an integrated terminal and made F5 do something with the file in front of you.

- For a shell script it ran the script in the terminal.
- For HTML it opened a preview that reloaded on save.
- The same pane could show a server running on localhost.

We also added a resizable split, sidebar refresh, and a font setting. Those three controls went into the build without a dedicated test pass.

## The thing I already reach for

When I want to change a file, I already know what I'll open. When I want to run something, I already have a terminal.

Putting them in one window sounds convenient. How often was moving between them actually bothering me? I had a better answer to “Can we put a terminal in this?” than to that question.

I like the impulse in Zaid Mukaddam's essay about beginning. An afternoon spent trying something can tell you more than another week of thinking about it.

I also kept coming back to Jason Cohen's point about builders. The work we know how to do can keep us busy while the harder question sits there.

For me it was whether the extra convenience would be enough to change a habit I was already happy with. [begin.](https://zaidmukaddam.com/blog/begin) · [The Code is your Enemy](https://longform.asmartbear.com/code-is-your-enemy/)

I'd still do the first experiment. I got to see what a Linux version could look like, and I got to press F5 on something real.

I'd stop there long enough to see which editor I reached for the next time I had actual work to do.

I reached for Sublime.
