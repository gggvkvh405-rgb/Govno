{
  description = "ByAzen - a desktop audio player (Electron)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils, ... }:
    let
      mkByAzen = pkgs:
        pkgs.buildNpmPackage rec {
          pname = "byazen";
          version = "0.8.2";
          src = self;

          npmDepsHash = "sha256-+29QplPSzu+grGcUU6ynj6cMXkScszLteHm6g0Ph4l4=";

          ELECTRON_SKIP_BINARY_DOWNLOAD = "1";
          forceGitDeps = true;
          npmInstallFlags = [ "--omit=dev" ];

          buildPhase = "true";

          installPhase =
            let
              appDir = "$out/share/byazen";
              runtimeDeps = pkgs.lib.makeBinPath [ pkgs.yt-dlp pkgs.ffmpeg ];
              desktop = pkgs.makeDesktopItem {
                name = "ByAzen";
                desktopName = "ByAzen";
                genericName = "Audio Player";
                exec = "byazen";
                icon = "byazen";
                categories = [ "AudioVideo" "Audio" "Player" ];
                startupWMClass = "byazen";
              };
            in
            ''
              runHook preInstall

              mkdir -p ${appDir}
              cp -r src assets search-text.js package.json node_modules ${appDir}/

              mkdir -p $out/bin
              makeWrapper ${pkgs.electron}/bin/electron $out/bin/byazen \
                --add-flags ${appDir} \
                --prefix PATH : ${runtimeDeps}

              mkdir -p $out/share/applications
              cp ${desktop}/share/applications/*.desktop $out/share/applications/

              mkdir -p $out/share/icons/hicolor/256x256/apps
              cp ${appDir}/assets/icon.png $out/share/icons/hicolor/256x256/apps/byazen.png

              runHook postInstall
            '';

          meta = with pkgs.lib; {
            description = "ByAzen - audio player made for humans";
            homepage = "https://github.com/gggvkvh405-rgb/Govno";
            license = licenses.mit;
            mainProgram = "byazen";
            platforms = platforms.linux ++ platforms.darwin;
          };
        };
    in
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        packages = {
          default = mkByAzen pkgs;
          byazen = mkByAzen pkgs;
        };

        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            nodejs
            python3
            yt-dlp
            ffmpeg
          ];

          shellHook = ''
            echo "ByAzen dev shell. Install deps and run with:"
            echo "  npm install && npm start"
          '';
        };
      })
    // {
      overlays.default = final: prev: {
        byazen = mkByAzen final;
      };
    };
}
