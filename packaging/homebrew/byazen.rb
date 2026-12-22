cask "byazen" do
  version "4.7.0"
  sha256 "0000000000000000000000000000000000000000000000000000000000000000"

  url "https://github.com/byazen/byazen-player/releases/download/v#{version}/ByAzen_#{version}_universal.dmg"
  name "ByAzen"
  desc "Music player with synced lyrics, crossfade and plugins"
  homepage "https://github.com/byazen/byazen-player"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on :macos

  app "ByAzen.app"

  zap trash: [
    "~/Library/Application Support/com.byazen.player",
    "~/Library/Caches/com.byazen.player",
    "~/Library/Preferences/com.byazen.player.plist",
    "~/Library/Saved Application State/com.byazen.player.savedState",
    "~/Library/WebKit/com.byazen.player",
  ]

  caveats <<~EOS
    ByAzen is not affiliated with Google or YouTube.

    The macOS build has not been tested on a real Mac, and it is not signed or
    notarized by Apple, so Gatekeeper blocks the first start. Allow it in
    System Settings > Privacy & Security > Open Anyway, or remove the quarantine flag:
      xattr -dr com.apple.quarantine "#{appdir}/ByAzen.app"
  EOS
end
