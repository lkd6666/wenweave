"""Build and verify a header-encrypted private archive using a password from stdin."""
from pathlib import Path
import sys

import py7zr


def main() -> None:
    stage, destination = map(Path, sys.argv[1:])
    password = sys.stdin.buffer.readline().decode("utf-8").rstrip("\r\n")
    if len(password) < 12:
        raise SystemExit("The backup password must contain at least 12 characters.")

    with py7zr.SevenZipFile(destination, "w", password=password, header_encryption=True) as archive:
        for child in sorted(stage.iterdir()):
            archive.writeall(child, arcname=child.name)
    with py7zr.SevenZipFile(destination, "r", password=password) as archive:
        if not archive.needs_password() or archive.testzip() is not None:
            raise SystemExit("Private backup verification failed.")


if __name__ == "__main__":
    main()
