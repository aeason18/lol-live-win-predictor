"""Start-with-Windows switch: a per-user Run key, so no admin rights are needed."""

import sys
import winreg
from pathlib import Path

RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"
NAME = "LoLWinOverlay"


def _command():
    if getattr(sys, "frozen", False):
        return f'"{sys.executable}"'
    pythonw = Path(sys.executable).with_name("pythonw.exe")  # no console window
    script = Path(__file__).with_name("lol_overlay.py")
    return f'"{pythonw if pythonw.exists() else sys.executable}" "{script}"'


def enabled():
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY) as key:
            return winreg.QueryValueEx(key, NAME)[0] == _command()
    except OSError:
        return False


def follow_moves():
    """If start-with-Windows is on but points at another copy of the .exe (an older build, or one
    that was moved), point it at this one, so Windows doesn't keep launching a stale version."""
    if not getattr(sys, "frozen", False):
        return  # running from source: leave the installed .exe's entry alone
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY) as key:
            current = winreg.QueryValueEx(key, NAME)[0]
    except OSError:
        return  # switched off: nothing to update
    if current != _command():
        print(f"Start with Windows pointed at {current}; updating it to this copy.")
        set_enabled(True)


def set_enabled(on):
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_SET_VALUE) as key:
        if on:
            winreg.SetValueEx(key, NAME, 0, winreg.REG_SZ, _command())
        else:
            try:
                winreg.DeleteValue(key, NAME)
            except FileNotFoundError:
                pass
