# amc selmedica: Plataforma de Análisis de Salud Laboral

amc selmedica es una aplicación web diseñada para facilitar la captura, gestión y análisis de datos de salud ocupacional. Permite a los profesionales de la salud laboral realizar encuestas detalladas a los empleados y generar reportes analíticos complejos en formato Excel, todo desde una interfaz intuitiva y segura.

## Resumen del Proyecto

### ¿Cómo se ha Creado?

amc selmedica fue construido de manera iterativa, comenzando como un formulario básico y evolucionando a través de una serie de mejoras solicitadas. Cada nueva funcionalidad, desde la gestión dinámica de empresas hasta el sofisticado motor de análisis de datos, se añadió para resolver necesidades específicas del usuario, resultando en una herramienta altamente personalizada y potente.

### Tecnologías Utilizadas

La aplicación está construida sobre un stack de tecnologías moderno y robusto, enfocado en el rendimiento y la experiencia de usuario. La versión de **Node.js** recomendada es la **20.x** o superior.

*   **Framework Principal**:
    *   Next.js: `^15.3.3`
    *   React: `^18.3.1`
*   **Lenguaje**:
    *   TypeScript: `^5`
*   **Base de Datos y Autenticación**:
    *   Firebase SDK: `^10.12.2` (Firestore y Authentication)
*   **Componentes de UI y Estilos**:
    *   ShadCN UI: Basado en Radix UI (`~1.x`) y Tailwind CSS.
    *   Tailwind CSS: `^3.4.1`
*   **Gestión de Formularios y Validación**:
    *   React Hook Form: `^7.54.2`
    *   Zod: `^3.24.2`
*   **Funcionalidades de IA**:
    *   Genkit (Google AI): `^1.14.1`
*   **Exportación a Excel**:
    *   SheetJS (xlsx): `^0.18.5` (cargado vía script)

### Almacenamiento y Seguridad de Datos

*   **Firebase Firestore**: Todos los datos, incluyendo perfiles de usuario, empresas y encuestas, se almacenan de forma segura en la base de datos NoSQL en la nube de Google, Firestore.
*   **Firebase Authentication**: Gestiona la autenticación de usuarios de forma segura.
*   **Reglas de Seguridad**: Se implementan reglas de seguridad robustas en Firestore para garantizar que los usuarios solo puedan acceder y modificar los datos para los que tienen permiso según su rol.

### Funcionalidades Destacadas

1.  **Gestión de Usuarios Basada en Roles**:
    *   **Admin**: Control total sobre la aplicación, incluyendo la gestión de usuarios, empresas y todos los registros.
    *   **Doctor**: Puede ver todos los registros y exportar informes, pero no puede modificar datos sensibles como usuarios o empresas.
    *   **Capturista**: Rol enfocado en la entrada de datos, solo puede crear nuevas encuestas para las empresas a las que está asignado.

2.  **Formulario de Encuesta Integral**:
    *   Captura de datos demográficos y laborales del asociado.
    *   Dos encuestas especializadas: una para molestias músculo-esqueléticas y otra para riesgos por bipedestación.

3.  **Gestión de Empresas Dinámica**:
    *   Funcionalidad completa para que los administradores puedan crear, ver y eliminar empresas.

4.  **Motor de Análisis y Exportación a Excel**:
    *   **Exportación Segregada**: La funcionalidad clave. Al exportar, la aplicación genera un archivo Excel donde cada empresa tiene su propio conjunto de pestañas.
    *   **Análisis Profundo**: El análisis incluye desglose demográfico, cálculo de IMC, puntuaciones de riesgo y más.
