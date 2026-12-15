IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'GestionPersonalDB')
    CREATE DATABASE GestionPersonalDB;
GO

USE GestionPersonalDB;
GO

/* =========================================================
   Tabla: Usuarios
   ========================================================= */
CREATE TABLE dbo.Usuarios (
    id              INT IDENTITY(1,1) NOT NULL,
    username        VARCHAR(50)      NOT NULL,
    email           VARCHAR(100)     NOT NULL,
    password_hash   VARCHAR(255)     NOT NULL,
    fecha_creacion  DATETIME         NOT NULL CONSTRAINT DF_Usuarios_FechaCreacion DEFAULT GETDATE(),
    CONSTRAINT PK_Usuarios PRIMARY KEY (id),
    CONSTRAINT UQ_Usuarios_Username UNIQUE (username),
    CONSTRAINT UQ_Usuarios_Email UNIQUE (email)
);
GO

/* =========================================================
   Tabla: Departamentos
   ========================================================= */
CREATE TABLE dbo.Departamentos (
    id          INT IDENTITY(1,1) NOT NULL,
    nombre      VARCHAR(100)      NOT NULL,
    descripcion VARCHAR(255)      NULL,
    CONSTRAINT PK_Departamentos PRIMARY KEY (id),
    CONSTRAINT UQ_Departamentos_Nombre UNIQUE (nombre)
);
GO

/* =========================================================
   Tabla: Cargos
   ========================================================= */
CREATE TABLE dbo.Cargos (
    id           INT IDENTITY(1,1) NOT NULL,
    nombre       VARCHAR(100)      NOT NULL,
    salario_base DECIMAL(10,2)     NOT NULL,
    CONSTRAINT PK_Cargos PRIMARY KEY (id),
    CONSTRAINT UQ_Cargos_Nombre UNIQUE (nombre),
    CONSTRAINT CK_Cargos_SalarioBase CHECK (salario_base >= 0)
);
GO

/* =========================================================
   Tabla: Empleados
   ========================================================= */
CREATE TABLE dbo.Empleados (
    id              INT IDENTITY(1,1) NOT NULL,
    dni             CHAR(8)           NOT NULL,
    nombres         VARCHAR(100)      NOT NULL,
    apellidos       VARCHAR(100)      NOT NULL,
    email           VARCHAR(100)      NOT NULL,
    telefono        VARCHAR(15)       NULL,
    fecha_ingreso   DATE              NOT NULL,
    departamento_id INT               NOT NULL,
    cargo_id        INT               NOT NULL,
    activo          BIT               NOT NULL CONSTRAINT DF_Empleados_Activo DEFAULT 1,
    CONSTRAINT PK_Empleados PRIMARY KEY (id),
    CONSTRAINT UQ_Empleados_DNI UNIQUE (dni),
    CONSTRAINT UQ_Empleados_Email UNIQUE (email),
    CONSTRAINT FK_Empleados_Departamentos FOREIGN KEY (departamento_id)
        REFERENCES dbo.Departamentos (id),
    CONSTRAINT FK_Empleados_Cargos FOREIGN KEY (cargo_id)
        REFERENCES dbo.Cargos (id)
);
GO

/* =========================================================
   Datos iniciales: Departamentos
   ========================================================= */
INSERT INTO dbo.Departamentos (nombre, descripcion)
VALUES
    ('Recursos Humanos', 'Gestión del talento humano y procesos de personal'),
    ('Tecnología',       'Desarrollo y soporte de sistemas informáticos'),
    ('Finanzas',         'Gestión contable y financiera de la organización'),
    ('Operaciones',      'Coordinación de procesos operativos y logísticos');
GO

/* =========================================================
   Datos iniciales: Cargos
   ========================================================= */
INSERT INTO dbo.Cargos (nombre, salario_base)
VALUES
    ('Analista',      2500.00),
    ('Desarrollador', 3200.00),
    ('Gerente',       5500.00),
    ('Asistente',     1800.00);
GO

/* =========================================================
   Datos iniciales: Empleados
   ========================================================= */
INSERT INTO dbo.Empleados (dni, nombres, apellidos, email, telefono, fecha_ingreso, departamento_id, cargo_id, activo)
VALUES
    ('12345678', 'María',  'González Pérez',   'maria.gonzalez@empresa.com',  '987654321', '2022-03-15', 1, 3, 1), -- RRHH / Gerente
    ('23456789', 'Carlos', 'Ramírez López',    'carlos.ramirez@empresa.com',  '987654322', '2023-01-10', 2, 2, 1), -- Tecnología / Desarrollador
    ('34567890', 'Ana',    'Torres Silva',     'ana.torres@empresa.com',      '987654323', '2023-06-20', 2, 1, 1), -- Tecnología / Analista
    ('45678901', 'Luis',   'Fernández Díaz',   'luis.fernandez@empresa.com',  '987654324', '2024-02-05', 3, 4, 1), -- Finanzas / Asistente
    ('56789012', 'Sofía',  'Mendoza Rojas',    'sofia.mendoza@empresa.com',   '987654325', '2024-08-12', 4, 1, 1); -- Operaciones / Analista
GO
