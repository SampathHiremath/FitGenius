"""
FitGenius Django project package initialization.
Registers PyMySQL as the MySQLdb driver so Django's MySQL backend works
without requiring native C compiler build tools on Windows.
"""
import pymysql

pymysql.install_as_MySQLdb()
