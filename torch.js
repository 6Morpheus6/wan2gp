// Only the fast moving kernel wheels come from app/setup_config.json:
// sparsegp, wgpkernels, nunchaku, light2xv, gguf.
// Everything else (torch, triton, flash attention, sageattention) stays pinned here,
// because it is tied to the torch version and does not change on its own.
// This launcher runs Python 3.11 and Torch 2.10, so the wheel names in setup_config.json
// are used exactly as written. Entries for Python 3.10 / Torch 2.7 are ignored.
const fs = require('fs')
const path = require('path')

const BITSANDBYTES = 'uv pip install bitsandbytes==0.49.2 --no-deps'
const NUMPY = 'uv pip install numpy==2.1.2'
const UNINSTALL_SPAS = 'uv pip uninstall spas-sage-attn'

function loadConfig() {
  const candidates = [
    path.resolve(__dirname, 'app', 'setup_config.json'),
    path.resolve(__dirname, 'setup_config.json'),
    path.resolve(process.cwd(), 'app', 'setup_config.json'),
    path.resolve(process.cwd(), 'setup_config.json')
  ]
  for (const file of candidates) {
    try {
      const config = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (config && config.components) {
        console.log('torch.js: reading kernel wheels from ' + file)
        return config
      }
    } catch (e) {
      // try the next location
    }
  }
  throw new Error('torch.js cannot read setup_config.json')
}

const CONFIG = loadConfig()

function component(group, key) {
  const bucket = (CONFIG.components || {})[group] || {}
  return bucket[key] || null
}

// A component command is either one string or one string per platform.
function platformCmd(item, platform) {
  if (!item || !item.cmd) return null
  if (typeof item.cmd === 'string') return item.cmd
  return item.cmd[platform] || null
}

function install(group, key, platform) {
  const cmd = platformCmd(component(group, key), platform)
  if (!cmd) {
    console.log('torch.js: setup_config.json has no ' + group + '.' + key + ' for ' + platform + ', step skipped')
    return null
  }
  // A {py} tag means the wheel is built for another Python version (3.10 / Torch 2.7).
  if (cmd.indexOf('{py}') >= 0) {
    console.log('torch.js: ' + group + '.' + key + ' is not built for Python 3.11, step skipped')
    return null
  }
  return 'uv pip install ' + cmd
}

// Drop the steps that setup_config.json has no entry for.
function steps(list) {
  return list.filter(Boolean)
}

const winGtx10 = [
  "uv pip install torch==2.7.1 torchvision==0.22.1 torchaudio==2.7.1 {{args && args.xformers ? 'xformers==0.0.30' : ''}} --index-url https://download.pytorch.org/whl/cu128 --force-reinstall --no-deps"
]

const winRtx20 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall --no-deps",
  'uv pip install "triton-windows>=3.2,<3.3"',
  "uv pip install sageattention==1.0.6",
  install('kernels', 'gguf', 'win'),
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'win'),
  install('kernels', 'wgpkernels', 'win'),
  BITSANDBYTES
])

const winRtx50 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall --no-deps",
  'uv pip install "triton-windows>=3.7.0.post26,<=3.7.1.post27"',
  "uv pip install https://github.com/deepbeepmeep/SageGP/releases/download/v1.0.5/sagegp-1.0.5+cu130torch2.10.0andhigher-cp310-abi3-win_amd64.whl",
  "uv pip install https://github.com/woct0rdho/SageAttention/releases/download/v2.2.0-windows.post4/sageattention-2.2.0+cu130torch2.9.0andhigher.post4-cp39-abi3-win_amd64.whl",
  "uv pip install https://github.com/mjun0812/flash-attention-prebuild-wheels/releases/download/v0.7.13/flash_attn-2.8.3+cu130torch2.10-cp311-cp311-win_amd64.whl",
  install('kernels', 'light2xv', 'win'),
  install('kernels', 'nunchaku_cu13', 'win'),
  install('kernels', 'gguf', 'win'),
  install('kernels', 'wgpkernels', 'win'),
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'win'),
  BITSANDBYTES
])

const winRtx30 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall --no-deps",
  'uv pip install "triton-windows>=3.7.0.post26,<=3.7.1.post27"',
  "uv pip install https://github.com/deepbeepmeep/SageGP/releases/download/v1.0.5/sagegp-1.0.5+cu130torch2.10.0andhigher-cp310-abi3-win_amd64.whl",
  "uv pip install https://github.com/woct0rdho/SageAttention/releases/download/v2.2.0-windows.post4/sageattention-2.2.0+cu130torch2.9.0andhigher.post4-cp39-abi3-win_amd64.whl",
  "uv pip install https://github.com/mjun0812/flash-attention-prebuild-wheels/releases/download/v0.7.13/flash_attn-2.8.3+cu130torch2.10-cp311-cp311-win_amd64.whl",
  install('kernels', 'gguf', 'win'),
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'win'),
  install('kernels', 'wgpkernels', 'win'),
  BITSANDBYTES
])

const linuxGtx10 = [
  "uv pip install torch==2.7.0 torchvision==0.22.0 torchaudio==2.7.0 {{args && args.xformers ? 'xformers==0.0.30' : ''}} --index-url https://download.pytorch.org/whl/cu128 --force-reinstall",
  NUMPY
]

const linuxRtx20 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall",
  "uv pip install sageattention==1.0.6",
  install('kernels', 'gguf', 'linux'),
  install('kernels', 'wgpkernels', 'linux'),
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'linux'),
  NUMPY,
  BITSANDBYTES
])

const linuxRtx50 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall",
  "uv pip install ../wheel/sageattention-2.2.0-cp311-cp311-linux_x86_64.whl",
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'linux'),
  "uv pip install https://github.com/deepbeepmeep/SageGP/releases/download/v1.0.5/sagegp-1.0.5+cu130torch2.10.0andhigher-cp310-abi3-linux_x86_64.whl",
  "uv pip install https://github.com/mjun0812/flash-attention-prebuild-wheels/releases/download/v0.7.16/flash_attn-2.8.3+cu130torch2.10-cp311-cp311-linux_x86_64.whl",
  install('kernels', 'gguf', 'linux'),
  install('kernels', 'light2xv', 'linux'),
  install('kernels', 'nunchaku_cu13', 'linux'),
  install('kernels', 'wgpkernels', 'linux'),
  NUMPY,
  BITSANDBYTES
])

const linuxRtx30 = steps([
  "uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 {{args && args.xformers ? 'xformers==0.0.34' : ''}} --index-url https://download.pytorch.org/whl/cu130 --force-reinstall",
  "uv pip install ../wheel/sageattention-2.2.0-cp311-cp311-linux_x86_64.whl",
  UNINSTALL_SPAS,
  install('sparge', 'sparsegp', 'linux'),
  "uv pip install https://github.com/deepbeepmeep/SageGP/releases/download/v1.0.5/sagegp-1.0.5+cu130torch2.10.0andhigher-cp310-abi3-linux_x86_64.whl",
  "uv pip install https://github.com/mjun0812/flash-attention-prebuild-wheels/releases/download/v0.7.16/flash_attn-2.8.3+cu130torch2.10-cp311-cp311-linux_x86_64.whl",
  install('kernels', 'gguf', 'linux'),
  install('kernels', 'wgpkernels', 'linux'),
  NUMPY,
  BITSANDBYTES
])

module.exports = {
  run: [
    // windows GTX10 / GTX16
    {
      "when": "{{platform === 'win32' && gpu === 'nvidia' && kernel.gpu_model && / (10|16)\\d+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": winGtx10
      },
      "next": null
    },
    // windows RTX20
    {
      "when": "{{platform === 'win32' && gpu === 'nvidia' && kernel.gpu_model && / 20.+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": winRtx20
      },
      "next": null
    },
    // windows RTX50
    {
      "when": "{{platform === 'win32' && gpu === 'nvidia' && kernel.gpu_model && / 50.+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": winRtx50
      },
      "next": null
    },
    // windows RTX30 / RTX40
    {
      "when": "{{platform === 'win32' && gpu === 'nvidia'}}",
      "method": "shell.run",
      "params": {
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": winRtx30
      },
      "next": null
    },
    // windows amd
    {
      "when": "{{platform === 'win32' && gpu === 'amd'}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "env": { "UV_SKIP_WHEEL_FILENAME_CHECK": "1" },
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": [
          "uv pip install https://github.com/scottt/rocm-TheRock/releases/download/v6.5.0rc-pytorch-gfx110x/torch-2.7.0a0+rocm_git3f903c3-cp311-cp311-win_amd64.whl",
          "uv pip install https://github.com/scottt/rocm-TheRock/releases/download/v6.5.0rc-pytorch-gfx110x/torchaudio-2.7.0a0+52638ef-cp311-cp311-win_amd64.whl",
          "uv pip install https://github.com/scottt/rocm-TheRock/releases/download/v6.5.0rc-pytorch-gfx110x/torchvision-0.22.0+9eb57cd-cp311-cp311-win_amd64.whl"
        ]
      },
      "next": null
    },
    // linux GTX10 / GTX16
    {
      "when": "{{platform === 'linux' && gpu === 'nvidia' && kernel.gpu_model && / (10|16)\\d+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": linuxGtx10
      },
      "next": null
    },
    // linux RTX20
    {
      "when": "{{platform === 'linux' && gpu === 'nvidia' && kernel.gpu_model && / 20.+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": linuxRtx20
      },
      "next": null
    },
    // linux RTX50
    {
      "when": "{{platform === 'linux' && gpu === 'nvidia' && kernel.gpu_model && / 50.+/.test(kernel.gpu_model)}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": linuxRtx50
      },
      "next": null
    },
    // linux RTX30 / RTX40
    {
      "when": "{{platform === 'linux' && gpu === 'nvidia'}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": linuxRtx30
      },
      "next": null
    },
    // linux rocm (amd)
    {
      "when": "{{platform === 'linux' && gpu === 'amd'}}",
      "method": "shell.run",
      "params": {
        "bluefairy": "off",
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": [
          "uv pip install torch==2.10.0 torchvision torchaudio --index-url https://download.pytorch.org/whl/rocm7.1 --force-reinstall",
          "uv pip install bitsandbytes==0.49.2 --no-deps"
        ]
      },
      "next": null
    },
    // apple silicon mac
    {
      "when": "{{platform === 'darwin' && arch === 'arm64'}}",
      "method": "shell.run",
      "params": {
        "venv_python": "{{args && args.venv_python ? args.venv_python : null}}",
        "venv": "{{args && args.venv ? args.venv : null}}",
        "path": "{{args && args.path ? args.path : '.'}}",
        "message": "uv pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu --force-reinstall --no-deps"
      }
    }
  ]
}
