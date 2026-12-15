from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Cargo, Departamento, Empleado
from app.schemas import (
    CargoOut,
    DepartamentoOut,
    EmpleadoCreate,
    EmpleadoOut,
    EmpleadoUpdate,
)
from app.security import get_current_user

router = APIRouter(tags=["Personal"], dependencies=[Depends(get_current_user)])


def _empleado_to_out(empleado: Empleado) -> EmpleadoOut:
    return EmpleadoOut(
        id=empleado.id,
        dni=empleado.dni,
        nombres=empleado.nombres,
        apellidos=empleado.apellidos,
        email=empleado.email,
        telefono=empleado.telefono,
        fecha_ingreso=empleado.fecha_ingreso,
        departamento_id=empleado.departamento_id,
        cargo_id=empleado.cargo_id,
        activo=empleado.activo,
        departamento_nombre=(
            empleado.departamento.nombre if empleado.departamento else None
        ),
        cargo_nombre=empleado.cargo.nombre if empleado.cargo else None,
    )


def _get_empleado_or_404(db: Session, empleado_id: int) -> Empleado:
    empleado = (
        db.query(Empleado)
        .options(joinedload(Empleado.departamento), joinedload(Empleado.cargo))
        .filter(Empleado.id == empleado_id)
        .first()
    )
    if not empleado:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Empleado no encontrado",
        )
    return empleado


def _validar_departamento_y_cargo(db: Session, departamento_id: int, cargo_id: int) -> None:
    departamento = (
        db.query(Departamento).filter(Departamento.id == departamento_id).first()
    )
    if not departamento:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El departamento especificado no existe",
        )

    cargo = db.query(Cargo).filter(Cargo.id == cargo_id).first()
    if not cargo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El cargo especificado no existe",
        )


@router.get("/empleados", response_model=list[EmpleadoOut])
def listar_empleados(db: Session = Depends(get_db)):
    empleados = (
        db.query(Empleado)
        .options(joinedload(Empleado.departamento), joinedload(Empleado.cargo))
        .order_by(Empleado.id)
        .all()
    )
    return [_empleado_to_out(empleado) for empleado in empleados]


@router.get("/empleados/{empleado_id}", response_model=EmpleadoOut)
def obtener_empleado(empleado_id: int, db: Session = Depends(get_db)):
    empleado = _get_empleado_or_404(db, empleado_id)
    return _empleado_to_out(empleado)


@router.post("/empleados", response_model=EmpleadoOut, status_code=status.HTTP_201_CREATED)
def crear_empleado(payload: EmpleadoCreate, db: Session = Depends(get_db)):
    if db.query(Empleado).filter(Empleado.dni == payload.dni).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El DNI ya está registrado",
        )

    if db.query(Empleado).filter(Empleado.email == payload.email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El email ya está registrado",
        )

    _validar_departamento_y_cargo(db, payload.departamento_id, payload.cargo_id)

    empleado = Empleado(**payload.model_dump())
    db.add(empleado)
    db.commit()
    db.refresh(empleado)

    empleado = _get_empleado_or_404(db, empleado.id)
    return _empleado_to_out(empleado)


@router.put("/empleados/{empleado_id}", response_model=EmpleadoOut)
def actualizar_empleado(
    empleado_id: int, payload: EmpleadoUpdate, db: Session = Depends(get_db)
):
    empleado = _get_empleado_or_404(db, empleado_id)

    dni_existente = (
        db.query(Empleado)
        .filter(Empleado.dni == payload.dni, Empleado.id != empleado_id)
        .first()
    )
    if dni_existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El DNI ya está registrado",
        )

    email_existente = (
        db.query(Empleado)
        .filter(Empleado.email == payload.email, Empleado.id != empleado_id)
        .first()
    )
    if email_existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El email ya está registrado",
        )

    _validar_departamento_y_cargo(db, payload.departamento_id, payload.cargo_id)

    for field, value in payload.model_dump().items():
        setattr(empleado, field, value)

    db.commit()
    db.refresh(empleado)

    empleado = _get_empleado_or_404(db, empleado.id)
    return _empleado_to_out(empleado)


@router.delete("/empleados/{empleado_id}")
def eliminar_empleado(empleado_id: int, db: Session = Depends(get_db)):
    empleado = _get_empleado_or_404(db, empleado_id)
    db.delete(empleado)
    db.commit()
    return {"message": "Empleado eliminado correctamente", "id": empleado_id}


@router.get("/departamentos", response_model=list[DepartamentoOut])
def listar_departamentos(db: Session = Depends(get_db)):
    return db.query(Departamento).order_by(Departamento.nombre).all()


@router.get("/cargos", response_model=list[CargoOut])
def listar_cargos(db: Session = Depends(get_db)):
    return db.query(Cargo).order_by(Cargo.nombre).all()
