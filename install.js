module.exports = {
  requires: {
    bundle: "ai"
  },
  run: [{
      when: "{{platform!== 'darwin' && vram < 6}}",
      method: "input",
      params: {
        title: "Your system does not meet the minimum requirements for Wan2GP",
        description: "You need a dedicated GPU with at least 6 GB VRAM and at least 16 GB System RAM to run Wan2GP." 
      },
      next: null
    },
    {
      when: "{{!exists('app')}}",
      method: "shell.run",
      params: {
        message: "git clone https://github.com/deepbeepmeep/Wan2GP app"
      }
    },
    {
      method: "script.start",
      params: {
        uri: "torch.js",
        params: {
          venv_python: "3.11",
          venv: "env",
          path: "app",
          xformers: true
        }
      }
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: [
          "uv pip install kaldifst==1.9.0",
          "uv pip install -r requirements.txt --index-strategy unsafe-best-match",
          "uv pip install hf-xet pip comtypes",
          "uv pip uninstall kernels",
        ]
      }
    },
    {
      when: "{{platform === 'win32' && gpu === 'amd'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "uv pip install numpy==1.26.4"
      }
    },
    // Linux RTX 20 (Turing, also Tesla T4): Triton 3.2, as Wan2GP's own RTX 20 profile installs.
    // Last, because the SparseGP and requirements installs bring back the Triton 3.6 that torch 2.10 pins.
    {
      when: "{{platform === 'linux' && gpu === 'nvidia' && kernel.gpu_model && !/ (10|16)\\d+/.test(kernel.gpu_model) && / 20.+/.test(kernel.gpu_model)}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: 'uv pip install "triton>=3.2,<3.3"'
      }
    },
    {
      method: "notify",
      params: {
        html: "Installation completed"
      }
    }
  ]
}
