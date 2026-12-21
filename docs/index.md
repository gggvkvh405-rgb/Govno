---
layout: home
title: ByAzen
markdown_styles: false
description: A lightweight Spotify client for Linux, macOS and Windows, with a ten-band equalizer, Winamp skins and MilkDrop. Free, open source, no browser engine.
seo:
  title: "ByAzen: Lightweight Spotify Client for Linux, Mac, Windows"
  full_title: true
  share_title: "ByAzen: Spotify, native and fast."
  share_description: A lightweight Spotify client for Linux, macOS and Windows, with an equalizer, Winamp skins and MilkDrop.
  image:
    path: /assets/images/social-card.png
    alt: "ByAzen: Spotify, native and fast. A desktop app with an equalizer, Winamp skins and MilkDrop, with the ByAzen window below showing its Home page."
    width: 1200
    height: 630
permalink: /
hero:
  logo: {src: /assets/images/logo.svg, alt: "", width: 72, height: 72, size: 72}
  name: "ByAzen:"
  text: "Spotify, native and fast."
  tagline: Spotify's desktop app runs inside a copy of Chromium. ByAzen is a lightweight Spotify client for Linux, macOS and Windows, written in Rust, with a ten-band equalizer, Winamp skins and MilkDrop built in.
  download:
    macos: https://github.com/gggvkvh405-rgb/Govno/releases/download/v0.18.0/byazen-v0.18.0-macos-universal.dmg
    windows: https://github.com/gggvkvh405-rgb/Govno/releases/download/v0.18.0/byazen-v0.18.0-x86_64-pc-windows-msvc.msi
    windows_arm: https://github.com/gggvkvh405-rgb/Govno/releases/download/v0.18.0/byazen-v0.18.0-aarch64-pc-windows-msvc.msi
    linux_command: curl -fsSL https://gggvkvh405-rgb.github.io/Govno/install | sh
  actions:
    - star: true
  note: Built with [fastframe](https://fastframe.dev).
---

{::nomarkdown}
{% include byazen/home.html %}
{:/nomarkdown}

<script type="application/ld+json">
{"@context":"https://schema.org","@type":"SoftwareApplication","name":"ByAzen","url":"https://gggvkvh405-rgb.github.io/Govno/","downloadUrl":"https://gggvkvh405-rgb.github.io/Govno/download/","softwareVersion":"{{ site.byazen_version }}","operatingSystem":"Linux, macOS, Windows","applicationCategory":"MultimediaApplication","softwareRequirements":"Spotify Premium for playback","license":"https://github.com/gggvkvh405-rgb/Govno/blob/main/LICENSE","isAccessibleForFree":true,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"image":"https://gggvkvh405-rgb.github.io/Govno/screenshot.png","screenshot":["https://gggvkvh405-rgb.github.io/Govno/assets/images/home/home-light.webp","https://gggvkvh405-rgb.github.io/Govno/assets/images/home/home-dark.webp"],"author":{"@type":"Organization","name":"ByAzen contributors","url":"https://github.com/gggvkvh405-rgb/Govno"}}
</script>
