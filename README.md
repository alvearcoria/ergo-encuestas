# amc selmedica: Plataforma de Análisis de Salud Laboral

amc selmedica es una aplicación web diseñada para facilitar la captura, gestión y análisis de datos de salud ocupacional. Permite a los profesionales de la salud laboral realizar encuestas detalladas a los empleados y generar reportes analíticos complejos en formato Excel, todo desde una interfaz intuitiva y segura.

## Resumen del Proyecto

### ¿Cómo se ha Creado?

amc selmedica fue construido de manera iterativa, comenzando como un formulario básico y evolucionando a través de una serie de mejoras solicitadas. Cada nueva funcionalidad, desde la gestión dinámica de empresas hasta el sofisticado motor de análisis de datos y las capacidades offline, se añadió para resolver necesidades específicas del usuario, resultando en una herramienta altamente personalizada y potente.

### Tecnologías Utilizadas

La aplicación está construida sobre un stack de tecnologías moderno y robusto, enfocado en el rendimiento y la experiencia de usuario. La versión de **Node.js** recomendada es la **20.x** o superior.

*   **Framework Principal**:
    *   Next.js: `^15.3.3`
    *   React: `^18.3.1`
*   **Lenguaje**:
    *   TypeScript: `^5`
*   **Base de Datos y Autenticación**:
    *   Firebase SDK: `^10.12.2` (Firestore y Authentication) con persistencia offline habilitada.
*   **Componentes de UI y Estilos**:
    *   ShadCN UI: Basado en Radix UI (`~1.x`) y Tailwind CSS.
    *   Tailwind CSS: `^3.4.1`
*   **Gestión de Formularios y Validación**:
    *   React Hook Form: `^7.54.2`
    *   Zod: `^3.24.2`
*   **Funcionalidades de IA**:
    *   Genkit (Google AI): `^1.14.1`
*   **Capacidades Offline**:
    *   next-pwa: `^5.6.0` para la funcionalidad de Aplicación Web Progresiva.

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
    *   Funcionalidad completa para que los administradores puedan crear, ver, editar y eliminar empresas con sus respectivas áreas de trabajo.

4.  **Motor de Análisis y Exportación a Excel**:
    *   **Análisis Visual**: Gráficos interactivos para visualizar la distribución de IMC, riesgos por bipedestación y zonas corporales con mayor dolor.
    *   **Exportación Segregada**: La funcionalidad clave. Al exportar, la aplicación genera un archivo Excel donde cada empresa tiene su propio conjunto de pestañas (datos y análisis), manteniendo los informes organizados.

5.  **Capacidades Offline (PWA)**:
    *   **Persistencia de Datos**: La aplicación utiliza la caché de Firestore para funcionar sin conexión a internet. Los datos de las encuestas se guardan localmente en el dispositivo y se sincronizan automáticamente con la nube cuando se recupera la conexión.
    *   **Aplicación Instalable**: Puede ser "instalada" en la pantalla de inicio de tabletas y móviles, ejecutándose en una ventana propia sin la interfaz del navegador, lo que mejora la experiencia y evita la apertura accidental de múltiples pestañas.
