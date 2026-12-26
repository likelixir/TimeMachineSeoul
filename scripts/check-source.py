"""Read a local Git export and compare every file and path to the current source tree."""
from hashlib import sha256
from pathlib import Path, PurePosixPath
from subprocess import check_output
from sys import argv
from zipfile import ZipFile

root=Path(__file__).resolve().parents[1]
target=Path(argv[1]) if len(argv)>1 else root / '.work/TimeMachineSeoul-source.zip'
prefix='TimeMachineSeoul/'
omitted={'.git','.work','.env','node_modules','dist','__pycache__','playwright-report','test-results'}
with ZipFile(target) as bundle:
    members=[s for s in bundle.namelist() if not s.endswith('/')]
    assert len(members)==len(set(members))
    paths=set()
    for member in members:
        path=PurePosixPath(member)
        assert member.startswith(prefix) and not path.is_absolute()
        assert '..' not in path.parts and not (set(path.parts) & omitted)
        original=path.relative_to('TimeMachineSeoul')
        assert not any(x.startswith('.env') for x in original.parts)
        local=(root/original)
        assert root in local.resolve().parents and local.is_file() and not local.is_symlink()
        assert local.read_bytes()==bundle.read(member),member
        paths.add(original.as_posix())
    for file in ['README.md','SOURCES.md','PROGRESS.md','RECONSTRUCTION.md','QA.md',
                 'package.json','package-lock.json','docs/gallery.html','docs/visual.html',
                 'docs/bench/performance.json','docs/screenshots/aerial.png',
                 'tests/museum.e2e.mjs','src/main.ts','src/scene/controller.ts','data/plan.json']:
        assert file in paths
    if (root/'.git').exists():
        tracked=check_output(['git','ls-files','-z'],cwd=root).decode().split('\x00')
        assert paths==set(tracked)-{''},'Archive and Git index differ'
        assert bundle.comment.decode()==check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    print(bundle.comment.decode(),len(paths),'files verified',target.stat().st_size,'bytes')
digest=sha256()
with target.open('rb') as src:
    for part in iter(lambda:src.read(1048576),b''):
        digest.update(part)
print(digest.hexdigest(),target.name)
