# amc selmedica: Plataforma de Análisis de Salud Laboral

amc selmedica es una aplicación web diseñada para facilitar la captura, gestión y análisis de datos de salud ocupacional. Permite a los profesionales de la salud laboral realizar encuestas detalladas a los empleados y generar reportes analíticos complejos en formato Excel, todo desde una interfaz intuitiva y segura.

## Resumen del Proyecto

### ¿Cómo se ha Creado?

amc selmedica fue construido de manera iterativa, comenzando como un formulario básico y evolucionando a través de una serie de mejoras solicitadas. Cada nueva funcionalidad, desde la gestión dinámica de empresas hasta el sofisticado motor de análisis de datos, se añadió para resolver necesidades específicas del usuario, resultando en una herramienta altamente personalizada y potente.

### Tecnologías Utilizadas

La aplicación está construida sobre un stack de tecnologías moderno y robusto, enfocado en el rendimiento y la experiencia de usuario:

*   **Framework**: [Next.js](https://nextjs.org/) (con React) utilizando el App Router para una navegación y renderizado eficientes.
*   **Lenguaje**: [TypeScript](https://www.typescriptlang.org/) para garantizar un código robusto y mantenible.
*   **Componentes de UI**: [ShadCN UI](https://ui.shadcn.com/) para una interfaz de usuario moderna, accesible y consistente.
*   **Estilos**: [Tailwind CSS](https://tailwindcss.com/) para un diseño rápido y personalizable.
*   **Gestión de Formularios**: [React Hook Form](https://react-hook-form.com/) para un manejo eficiente y performante de los formularios.
*   **Validación de Datos**: [Zod](https://zod.dev/) para definir esquemas y validar los datos del formulario de manera segura.
*   **Exportación a Excel**: La librería [SheetJS (xlsx)](https://sheetjs.com/) se utiliza para generar los archivos de Excel.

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
