---
title: Here's How to Install Flatpak on Ubuntu 24.04
excerpt: Flatpak is a software packaging system with self-contained application bundles. Step-by-step guide to install and enable Flatpak on Ubuntu 24.04 with Flathub repository.
publishDate: 'June 02 2024'
tags:
  - Tutorial
  - Ubuntu
  - Linux
isFeatured: false
seo:
  description: "Learn how to install and manage Flatpak applications on Ubuntu 24.04. The complete guide to using Flathub for a more stable Linux app experience."
---

Flatpak is another software packaging system that offers self-contained application bundles. Mostly these bundles have all the peer dependencies for the specific package. It is a more one-liner solution just like Snapcraft. It also has a vast repository of applications.

## Installing Flatpak

### Step 1: Open the terminal

Open the terminal using the quick command _CTRL + ALT + A._

![Opening terminal with Ctrl+Alt+T shortcut](/media/blog/install-flatpak-ubuntu/images/01-open-terminal.png)

### Step 2: Install flatpak

Run the following command. Enter your password when prompted. This will download and install the necessary Flatpak packages.

```bash
sudo apt install flatpak
```

Write Y and press Enter

![Running sudo apt install flatpak command in terminal](/media/blog/install-flatpak-ubuntu/images/02-apt-install-flatpak.png)

### Step 3: Enable flatpak

We have installed Flatpak but access to the repository is not available right now, to make Flatpak functional, run the following command;

```bash
flatpak remote-add --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
```

![Adding flathub repository with flatpak remote-add command](/media/blog/install-flatpak-ubuntu/images/03-enable-flathub.png)

**Now we need to restart our computer.**

### Step 4: Software Flatpak Plugin

The next step is to install the Software Flatpak plugin:

```bash
sudo apt install gnome-software-plugin-flatpak
```

**Start:**

![Installing gnome-software-plugin-flatpak package](/media/blog/install-flatpak-ubuntu/images/04-plugin-install-start.png)

**Final:**

![Software Flatpak plugin installation completed successfully](/media/blog/install-flatpak-ubuntu/images/05-plugin-install-complete.png)

### Step 5: Troubleshooting (Optional)

Some users may face the following error if the package repository was not correctly added.

**Problem**

![Flathub repository error message in terminal](/media/blog/install-flatpak-ubuntu/images/06-error-message.png)

**Let's fix the problem, use following command**

It will ask you for password 2 times, provide that.

```bash
flatpak remote-delete --force flathub
flatpak remote-add --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
```

## Time to test

Let's test it by installing something. I have to install ksnip.

```bash
flatpak install flathub org.ksnip.ksnip
```

Installed…

![Ksnip application installed via Flatpak running on Ubuntu](/media/blog/install-flatpak-ubuntu/images/07-ksnip-installed.png)

Watch the complete installation process:

<div class="video-wrapper not-prose">
  <video controls>
    <source src="/media/blog/install-flatpak-ubuntu/flatpak-ksnip-install-demo.webm" type="video/webm">
    Your browser does not support the video tag.
  </video>
</div>

For the other ways to install apps, see [how to install software on Ubuntu](/blog/install-software-ubuntu/).
