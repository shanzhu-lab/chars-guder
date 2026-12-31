{
  description = "Andreas Guder's Etymographien of the 2,420 most frequent Chinese characters as structured data";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    chars-makemeahanzi = {
      url = "github:shanzhu-lab/chars-makemeahanzi";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        rust-overlay.follows = "rust-overlay";
        crane.follows = "crane";
        treefmt-nix.follows = "treefmt-nix";
      };
    };
    rust-overlay = {
      url = "github:oxalica/rust-overlay";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    crane.url = "github:ipetkov/crane";
    treefmt-nix = {
      url = "github:numtide/treefmt-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      chars-makemeahanzi,
      rust-overlay,
      crane,
      treefmt-nix,
    }:
    let
      inherit (nixpkgs) lib;
      forAllSystems =
        f:
        lib.genAttrs [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ] (
          system:
          f (
            import nixpkgs {
              inherit system;
              overlays = [ (import rust-overlay) ];
            }
          )
        );

      project =
        pkgs:
        let
          toolchain = pkgs.rust-bin.fromRustupToolchainFile ./rust-toolchain.toml;
          craneLib = (crane.mkLib pkgs).overrideToolchain (_: toolchain);
          cargo = {
            pname = "chars-guder";
            version = "1.0.0";
            src = craneLib.cleanCargoSource ./.;
            strictDeps = true;
          };
          cargoArtifacts = craneLib.buildDepsOnly cargo;
          builder = craneLib.buildPackage (
            cargo
            // {
              inherit cargoArtifacts;
              cargoExtraArgs = "-p chars-guder-builder";
              doCheck = false;
            }
          );
          strokes = chars-makemeahanzi.packages.${pkgs.stdenv.hostPlatform.system}.default;
          licenses = "${pkgs.spdx-license-list-data.text}/text";
          python = pkgs.python315;
          src = lib.fileset.toSource {
            root = ./.;
            fileset = lib.fileset.unions [
              ./builder/build.py
              ./builder/guder
              ./source
              ./entries.json
            ];
          };
          dataset =
            pkgs.runCommand "chars-guder"
              {
                meta = {
                  description = "Andreas Guder's Etymographien of the 2,420 most frequent Chinese characters as structured data";
                  homepage = "https://github.com/shanzhu-lab/chars-guder";
                  license = [ lib.licenses.cc-by-sa-40 ];
                };
              }
              ''
                ${python}/bin/python3 -B ${src}/builder/build.py \
                  --strokes ${strokes}/strokes.json \
                  --licenses ${licenses} \
                  --source ${src}/source \
                  --entries ${src}/entries.json \
                  --out $out
                ${builder}/bin/chars-guder-builder schema --out $out/schema
              '';
          nodeModules = pkgs.importNpmLock.buildNodeModules {
            npmRoot = ./site;
            nodejs = pkgs.nodejs_26;
          };
          linkNodeModules = ''
            mkdir -p node_modules
            ln -sfn ${nodeModules}/node_modules/{.bin,.package-lock.json,*} node_modules/
          '';
          siteData =
            pkgs.runCommand "chars-guder-site-data"
              {
                src = lib.fileset.toSource {
                  root = ./.;
                  fileset = lib.fileset.unions [
                    ./builder/guder
                    ./builder/tools
                    ./source
                    ./entries.json
                  ];
                };
              }
              ''
                PYTHONPATH=$src/builder ${python}/bin/python3 -B -m tools.site \
                  --strokes ${strokes}/strokes.json \
                  --out $out
              '';
          siteTree = ''
            cp -r --no-preserve=mode ${
              lib.fileset.toSource {
                root = ./.;
                fileset = lib.fileset.unions [
                  ./site
                  ./entries.json
                ];
              }
            } tree
            cd tree/site
            ${linkNodeModules}
            mkdir -p static
            cp -r --no-preserve=mode ${siteData} static/data
            export HOME=$TMPDIR
          '';
          site =
            pkgs.runCommand "chars-guder-site"
              {
                nativeBuildInputs = [ pkgs.nodejs_26 ];
                meta = {
                  description = "The site that corrects the entries of chars-guder";
                  homepage = "https://github.com/shanzhu-lab/chars-guder";
                  license = [
                    lib.licenses.mit
                    lib.licenses.asl20
                    lib.licenses.cc-by-sa-40
                    lib.licenses.arphicpl
                  ];
                };
              }
              ''
                ${siteTree}
                npm run build
                cp -r dist $out
              '';
          preview = pkgs.writeShellApplication {
            name = "chars-guder-preview";
            runtimeInputs = [ pkgs.nodejs_26 ];
            runtimeEnv = {
              CHROME = lib.getExe pkgs.chromium;
              FONTCONFIG_FILE = pkgs.makeFontsConf {
                fontDirectories = [
                  pkgs.noto-fonts
                  pkgs.noto-fonts-cjk-serif
                  pkgs.noto-fonts-cjk-sans
                ];
              };
            };
            text = ''
              exec node ${./site/scripts/preview.ts} ${site} "$@"
            '';
          };
          treefmt = treefmt-nix.lib.evalModule pkgs {
            projectRootFile = "flake.nix";
            programs = {
              nixfmt.enable = true;
              taplo.enable = true;
              ruff-format.enable = true;
              rustfmt = {
                enable = true;
                package = toolchain;
                edition = "2024";
              };
              dprint = {
                enable = true;
                includes = [
                  "*.md"
                  "*.json"
                  "*.yaml"
                  "*.yml"
                ];
                settings = {
                  markdown.textWrap = "maintain";
                  plugins = pkgs.dprint-plugins.getPluginList (
                    plugins: with plugins; [
                      dprint-plugin-markdown
                      dprint-plugin-json
                      g-plane-pretty_yaml
                    ]
                  );
                };
              };
            };
            settings.formatter.dprint.options = [ "--no-gitignore" ];
            settings.global.excludes = [
              "LICENSES/*"
              "*/LICENSE-*"
              "builder/uv.lock"
              "entries.json"
              "source/*"
              "corrections/*"
              "site/package-lock.json"
            ];
          };
        in
        {
          inherit
            toolchain
            craneLib
            cargo
            cargoArtifacts
            builder
            strokes
            licenses
            python
            dataset
            treefmt
            linkNodeModules
            siteTree
            site
            preview
            ;
        };
    in
    {
      packages = forAllSystems (
        pkgs:
        let
          inherit (project pkgs) dataset site preview;
        in
        {
          default = dataset;
          chars-guder = dataset;
          inherit site;
        }
        // lib.optionalAttrs pkgs.stdenv.hostPlatform.isLinux { inherit preview; }
      );

      checks = forAllSystems (
        pkgs:
        let
          p = project pkgs;
        in
        {
          package = p.dataset;
          tests = p.craneLib.cargoNextest (p.cargo // { inherit (p) cargoArtifacts; });
          read = pkgs.runCommand "chars-guder-read" { } ''
            ${p.builder}/bin/chars-guder-builder check --result ${p.dataset}
            touch $out
          '';
          formatting = p.treefmt.config.build.check self;
          inherit (p) site;
          site-tests = pkgs.runCommand "chars-guder-site-tests" { nativeBuildInputs = [ pkgs.nodejs_26 ]; } ''
            ${p.siteTree}
            npm run test
            touch $out
          '';
        }
      );

      devShells = forAllSystems (
        pkgs:
        let
          p = project pkgs;
        in
        {
          default = pkgs.mkShell {
            packages = with pkgs; [
              p.toolchain
              p.treefmt.config.build.wrapper
              prek
              typos
              reuse
              statix
              deadnix
              actionlint
              zizmor
              cargo-deny
              cargo-nextest
              cargo-shear
              p.python
              uv
              ruff
              ty
              nodejs_26
            ];
            shellHook = ''
              if [ -f site/package-lock.json ] && { [ ! -e site/node_modules ] || [ -L site/node_modules/.package-lock.json ]; }; then
                (cd site && ${p.linkNodeModules})
              fi
            '';
            env = {
              GUDER_STROKES = "${p.strokes}/strokes.json";
              GUDER_LICENSES = p.licenses;
              PYTHONPATH = "builder";
              UV_PYTHON = "${p.python}/bin/python3";
              UV_PYTHON_DOWNLOADS = "never";
              UV_NO_SYNC = "1";
            };
          };
        }
      );

      formatter = forAllSystems (pkgs: (project pkgs).treefmt.config.build.wrapper);
    };
}
