module.exports = {
  run: [{
    method: "shell.run",
    params: {
      message: "git pull"
    }
  }, {
    method: "shell.run",
    params: {
      path: "app",
      message: "git pull"
    }
  }, {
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
  }, {
    method: "shell.run",
    params: {
      venv: "env",
      path: "app",
      message: [
        "uv pip install kaldifst==1.9.0",
        "uv pip install -r requirements.txt --index-strategy unsafe-best-match",
        "uv pip install comtypes"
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
  }]
}
