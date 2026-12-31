import glob
import io
import os
import pathlib

import pytest

from spreen_clean import Application


PATTERN = '*.txt'


def test_invalid_mode(tmp_dir: str) -> None:
    with pytest.raises(Application.InvalidModeError) as excinfo:
        Application.run(dirname=tmp_dir, pattern=PATTERN, mode='a')
    assert str(excinfo.value) == (
        'a is invalid mode. Provide either `d`(default) or `e`.'
    )


def test_run_in_dry_run_mode_with_default_mode(tmp_dir: str) -> None:
    Application.run(dirname=tmp_dir, pattern=PATTERN)
    assert len(glob.glob(
        os.path.join(tmp_dir, '**', PATTERN), recursive=True)) == 100


def test_run_in_dry_run_mode_with_explicit_d_mode(tmp_dir: str) -> None:
    Application.run(dirname=tmp_dir, pattern=PATTERN, mode='d')
    assert len(glob.glob(
        os.path.join(tmp_dir, '**', PATTERN), recursive=True)) == 100


def test_run_in_exec_mode(tmp_dir: str) -> None:
    Application.run(dirname=tmp_dir, pattern=PATTERN, mode='e')
    assert len(glob.glob(
        os.path.join(tmp_dir, '**', PATTERN), recursive=True)) == 0


def test_run_announces_the_dry_run_progress(tmp_dir: str) -> None:
    stream = io.StringIO()
    Application.run(dirname=tmp_dir, pattern=PATTERN, io=stream)
    output = stream.getvalue()
    assert f'Target dirname is {os.path.abspath(tmp_dir)}' in output
    assert ('========== [DRY RUN] '
            'Total File Count to Clean: 100 ==========') in output
    cleaning = os.path.join(tmp_dir, 'test_file_001.txt')
    assert f'========== [DRY RUN] Cleaning {cleaning} ==========' in output


def test_run_announces_the_execution_progress(tmp_dir: str) -> None:
    stream = io.StringIO()
    Application.run(dirname=tmp_dir, pattern=PATTERN, mode='e', io=stream)
    output = stream.getvalue()
    assert '========== [EXECUTION] Start Cleaning *.txt ==========' in output
    assert '========== [EXECUTION] Cleaned *.txt ==========' in output
    assert ('========== [EXECUTION] '
            'Total Cleaned File Count: 100 ==========') in output


def test_run_announces_empty_when_nothing_matches(tmp_dir: str) -> None:
    stream = io.StringIO()
    Application.run(dirname=tmp_dir, pattern='*.log', io=stream)
    assert ('========== [DRY RUN] '
            'No *.log Remains ==========') in stream.getvalue()


def test_run_refuses_a_filesystem_root() -> None:
    stream = io.StringIO()
    with pytest.raises(Application.RootDirnameError) as excinfo:
        Application.run(dirname='/', pattern=PATTERN, io=stream)
    assert str(excinfo.value) == (
        '/ is a filesystem root. Provide a narrower dirname.'
    )
    assert stream.getvalue() == ''


@pytest.mark.parametrize(
    'pattern', ['', '/', '.', '..', '../*.txt', '/*', '{..,a}/*.txt'])
def test_run_refuses_patterns_that_reach_beyond_the_dirname(
        tmp_dir: str, pattern: str) -> None:
    stream = io.StringIO()
    with pytest.raises(Application.InvalidPatternError) as excinfo:
        Application.run(
            dirname=tmp_dir, pattern=pattern, mode='e', io=stream)
    assert str(excinfo.value) == (
        f'`{pattern}` matches more than what is below '
        f'{os.path.abspath(tmp_dir)}. Provide a narrower pattern.'
    )
    assert stream.getvalue() == ''
    assert len(glob.glob(os.path.join(tmp_dir, PATTERN))) == 100


def test_two_dots_inside_a_name_are_no_parent(tmp_dir: str) -> None:
    path = os.path.join(tmp_dir, 'a..b.txt')
    with open(path, 'w', encoding='utf-8'):
        pass
    Application.run(dirname=tmp_dir, pattern='a..b.txt', mode='e')
    assert not os.path.exists(path)


@pytest.mark.parametrize('pattern', ['*', '*/', '*.txt', 'link', 'link/'])
def test_what_a_link_points_at_is_kept(
        tmp_path: pathlib.Path, pattern: str) -> None:
    kept = tmp_path / 'other' / 'sub' / 'a.txt'
    kept.parent.mkdir(parents=True)
    kept.touch()
    dirname = tmp_path / 'target'
    dirname.mkdir()
    (dirname / 'link').symlink_to(tmp_path / 'other')
    Application.run(dirname=str(dirname), pattern=pattern, mode='e')
    assert kept.exists()
    assert (dirname / 'link').is_symlink() == (pattern == '*.txt')


def test_directories_are_deleted_with_their_files(
        tmp_path: pathlib.Path) -> None:
    (tmp_path / 'sub' / 'deep').mkdir(parents=True)
    (tmp_path / 'sub' / 'deep' / 'a.txt').touch()
    Application.run(dirname=str(tmp_path), mode='e')
    assert not list(tmp_path.iterdir())
