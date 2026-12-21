# ByAzen on Nix

The `flake.nix` exposes three things:

- `packages.byazen` (also `packages.default`) — the installable app
- `overlays.default` — an overlay for nixpkgs
- `devShells.default` — a shell for hacking on ByAzen

## Install into your system config (Flakes)

Add the input:

```nix
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    byazen.url = "github:gggvkvh405-rgb/Govno";
  };

  outputs = { self, nixpkgs, byazen, ... }: {
    nixosConfigurations.myhost = nixpkgs.lib.nixosSystem {
      system = "x86_64-linux";
      modules = [
        ({ pkgs, ... }: {
          environment.systemPackages = [ byazen.packages.x86_64-linux.default ];
        })
      ];
    };
  };
}
```

For home-manager, inside your home config:

```nix
{
  inputs.byazen.url = "github:gggvkvh405-rgb/Govno";

  outputs = { nixpkgs, home-manager, byazen, ... }: {
    homeConfigurations.you = home-manager.lib.homeManagerConfiguration {
      pkgs = nixpkgs.legacyPackages.x86_64-linux;
      modules = [
        ({ pkgs, ... }: {
          home.packages = [ byazen.packages.x86_64-linux.default ];
        })
      ];
    };
  };
}
```

## Install via an overlay

Useful when you want `pkgs.byazen` available everywhere rather than referencing `byazen.packages...` directly:

```nix
{
  inputs.byazen.url = "github:gggvkvh405-rgb/Govno";

  outputs = { nixpkgs, byazen, ... }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs {
        inherit system;
        overlays = [ byazen.overlays.default ];
      };
    in {
      nixosConfigurations.myhost = pkgs.lib.nixosSystem {
        inherit system;
        modules = [{ environment.systemPackages = [ pkgs.byazen ]; }];
      };
    };
}
```

## One-off / user installs (no config change)

```bash
# install into your profile
nix profile install github:gggvkvh405-rgb/Govno

# or just run it once
nix run github:gggvkvh405-rgb/Govno

# from a local checkout
nix profile install .
nix run .
```

After installing, `byazen` is on your `PATH` and a `ByAzen` desktop entry + icon are registered.

## Development shell

```bash
git clone https://github.com/gggvkvh405-rgb/Govno
cd Govno
nix develop          # nodejs, python3, yt-dlp, ffmpeg
npm install
npm start
```

## Notes

- The package wraps the nixpkgs `electron` with the app directory and puts `yt-dlp` and `ffmpeg` on `PATH`, so ByAzen finds them instead of self-downloading.
- `npmDepsHash` in `flake.nix` must be updated whenever `package.json`/`package-lock.json` change. Rebuild with a wrong/placeholder hash and copy the reported `got:` value, or regenerate it with `nix-prefetch-npm-deps` / `prefetch-npm-deps`.
