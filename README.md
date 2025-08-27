# Sentinel: Plataforma de Análisis de Salud Laboral

Sentinel es una aplicación web diseñada para facilitar la captura, gestión y análisis de datos de salud ocupacional. Permite a los profesionales de la salud laboral realizar encuestas detalladas a los empleados y generar reportes analíticos complejos en formato Excel, todo desde una interfaz intuitiva y segura.

## Resumen del Proyecto

### ¿Cómo se ha Creado?

Sentinel fue construido de manera iterativa, comenzando como un formulario básico y evolucionando a través de una serie de mejoras solicitadas. Cada nueva funcionalidad, desde la gestión dinámica de empresas hasta el sofisticado motor de análisis de datos, se añadió para resolver necesidades específicas del usuario, resultando en una herramienta altamente personalizada y potente.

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

Este es uno de los aspectos más importantes de Sentinel.

*   **Almacenamiento 100% Local**: Todos los datos que se ingresan en la aplicación, incluyendo la información de los empleados, los resultados de las encuestas y la lista de empresas, **se guardan exclusivamente en el `localStorage` del navegador del usuario**.
*   **Máxima Privacidad**: Ninguna información se envía a un servidor externo o a la nube. Los datos permanecen en el equipo desde el que se accede a la aplicación. Esto garantiza la máxima confidencialidad y seguridad de la información sensible de los trabajadores, cumpliendo con estrictos estándares de privacidad.
*   **Persistencia**: La información guardada permanece disponible entre sesiones, siempre y cuando se acceda desde el mismo navegador y no se borren los datos de navegación.

### Funcionalidades Destacadas

1.  **Formulario de Encuesta Integral**:
    *   Captura de datos demográficos y laborales del asociado.
    *   Dos encuestas especializadas: una para molestias músculo-esqueléticas y otra para riesgos por bipedestación.
    *   Campos de entrada de etiquetas dinámicas para riesgos, enfermedades y cargas físicas, con sugerencias y adición automática.

2.  **Gestión de Empresas Dinámica**:
    *   Un menú desplegable para seleccionar empresas existentes.
    *   Funcionalidad para añadir nuevas empresas sobre la marcha.
    *   Opción para eliminar empresas de la lista de forma segura, con un diálogo de confirmación.
    *   La lista de empresas se guarda localmente para futuras sesiones.

3.  **Motor de Análisis y Exportación a Excel**:
    *   **Exportación Segregada**: La funcionalidad clave de Sentinel. Al exportar, la aplicación genera un archivo Excel donde cada empresa tiene su propio conjunto de pestañas, evitando la mezcla de datos.
    *   **Pestañas por Empresa**: Para cada compañía, se crea una pestaña con los datos brutos de sus empleados y una segunda pestaña con un análisis estadístico detallado y exclusivo para esa empresa.
    *   **Análisis Profundo**: El análisis incluye:
        *   Desglose demográfico (género, rangos de edad).
        *   Cálculo y clasificación del Índice de Masa Corporal (IMC).
        *   Puntuaciones de riesgo para las encuestas.
        *   Análisis de riesgo por puesto de trabajo y por área.
        *   Análisis cruzado por género, edad y tipo de carga física.
    *   **Acceso a Evidencias**: Las fotos y evidencias se incluyen como texto base64 en el Excel, con instrucciones claras para visualizarlas en un navegador, superando las limitaciones de la exportación directa de imágenes.
