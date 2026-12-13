import os,sys,subprocess
from pathlib import Path
src=Path(os.environ['COLAB_IN'])
sys.path.insert(0,str(next(src.rglob('run_blender_batch.py')).parent))
from run_blender_batch import install_portable_blender
binary,version,url=install_portable_blender(Path('/tmp/blender'))
subprocess.run([str(binary),'--background','--factory-startup','--python-exit-code','1','--python',str(next(src.rglob('reparto.py'))),'--',os.environ['COLAB_OUT']],check=True)
