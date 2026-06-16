import importlib.util
import os
import socket
import sys
import traceback
from pathlib import Path

import oracledb


def detect_client_lib_dir():
    candidates = []

    env_candidates = [
        os.getenv('ORACLE_CLIENT_LIB_DIR'),
        os.getenv('ORACLE_HOME'),
        os.getenv('ORACLE_HOME_BIN'),
        os.getenv('ORACLE_LIB_DIR'),
    ]
    for value in env_candidates:
        if value:
            candidates.append(value)
            candidates.append(os.path.join(value, 'BIN'))
            candidates.append(os.path.join(value, 'LIB'))

    candidates.extend([
        r'D:\oracle\product\10.2.0\db_15',
        r'D:\oracle\product\10.2.0\db_15\BIN',
        r'D:\oracle\product\10.2.0\db_15\LIB',
        r'D:\oracle\product\10.2.0\db_1\BIN',
        r'D:\oracle\product\10.2.0\db_1\LIB',
    ])

    seen = set()
    for candidate in candidates:
        norm = os.path.normcase(os.path.normpath(candidate))
        if norm not in seen and os.path.isdir(candidate):
            seen.add(norm)
            if os.path.exists(os.path.join(candidate, 'oci.dll')):
                return candidate

    for candidate in Path(r'D:\oracle\product\10.2.0').rglob('oci.dll'):
        if 'BIN' in str(candidate) or 'LIB' in str(candidate):
            return str(candidate.parent)

    return None


def build_dsn(host, port, service_name):
    explicit = os.getenv('ORACLE_DSN')
    if explicit:
        return explicit
    return f'{host}:{port}/{service_name}'


def connect_oracle():
    host = os.getenv('ORACLE_HOST', '127.0.0.1')
    port = int(os.getenv('ORACLE_PORT', '1521'))
    service_name = os.getenv('ORACLE_SERVICE_NAME', os.getenv('ORACLE_SID', 'ORCL'))
    user = os.getenv('ORACLE_USER', 'system')
    password = os.getenv('ORACLE_PASSWORD', 'oracle')
    dsn = build_dsn(host, port, service_name)

    print('Oracle detection report')
    print('Python:', sys.version.split()[0])
    print('oracledb:', importlib.util.find_spec('oracledb'))
    print('cx_Oracle:', importlib.util.find_spec('cx_Oracle'))
    print('USE_ORACLE_DB:', os.getenv('USE_ORACLE_DB', 'true'))
    print('ORACLE_HOST:', host)
    print('ORACLE_PORT:', port)
    print('ORACLE_SERVICE_NAME:', service_name)
    print('ORACLE_DSN:', dsn)
    print('ORACLE_USER:', user)
    print('ORACLE_PASSWORD:', '***' if password else 'not set')

    try:
        with socket.create_connection((host, port), timeout=5):
            print('Listener reachable:', host, port)
    except Exception as exc:
        print('Listener reachable: NO')
        print('Listener error:', repr(exc))
        return None, exc

    try:
        conn = oracledb.connect(user=user, password=password, dsn=dsn)
        return conn, None
    except Exception as first_exc:
        lib_dir = detect_client_lib_dir()
        print('Thin-mode connection failed:', repr(first_exc))
        if lib_dir:
            print('Detected Oracle client path:', lib_dir)
            try:
                oracledb.init_oracle_client(lib_dir=lib_dir)
                conn = oracledb.connect(user=user, password=password, dsn=dsn)
                return conn, None
            except Exception as thick_exc:
                return None, thick_exc
        return None, first_exc


def main():
    conn, error = connect_oracle()

    if conn is None:
        print('Connection success: FAILED')
        print('Exact Oracle error:', str(error))
        print('Error repr:', repr(error))
        traceback.print_exception(type(error), error, error.__traceback__)
        return 1

    try:
        print('Connection success: OK')
        print('Oracle version:', conn.version)
        print('Current user:', conn.username)

        cur = conn.cursor()
        cur.execute('SELECT * FROM dual')
        row = cur.fetchone()
        print('Test query (SELECT * FROM dual):', row)
        cur.close()
    except Exception as exc:
        print('Connection success: FAILED during query')
        print('Exact Oracle error:', repr(exc))
        traceback.print_exception(type(exc), exc, exc.__traceback__)
        return 1
    finally:
        try:
            conn.close()
        except Exception:
            pass

    return 0


if __name__ == '__main__':
    raise SystemExit(main())
