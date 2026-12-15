from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Usuario(Base):
    __tablename__ = "Usuarios"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    fecha_creacion = Column(DateTime, nullable=False, server_default=func.getdate())


class Departamento(Base):
    __tablename__ = "Departamentos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), unique=True, nullable=False)
    descripcion = Column(String(255), nullable=True)

    empleados = relationship("Empleado", back_populates="departamento")


class Cargo(Base):
    __tablename__ = "Cargos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), unique=True, nullable=False)
    salario_base = Column(Numeric(10, 2), nullable=False)

    empleados = relationship("Empleado", back_populates="cargo")


class Empleado(Base):
    __tablename__ = "Empleados"

    id = Column(Integer, primary_key=True, index=True)
    dni = Column(String(8), unique=True, nullable=False, index=True)
    nombres = Column(String(100), nullable=False)
    apellidos = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    telefono = Column(String(15), nullable=True)
    fecha_ingreso = Column(Date, nullable=False)
    departamento_id = Column(Integer, ForeignKey("Departamentos.id"), nullable=False)
    cargo_id = Column(Integer, ForeignKey("Cargos.id"), nullable=False)
    activo = Column(Boolean, nullable=False, default=True, server_default="1")

    departamento = relationship("Departamento", back_populates="empleados")
    cargo = relationship("Cargo", back_populates="empleados")
