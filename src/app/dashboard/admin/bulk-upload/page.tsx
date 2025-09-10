
'use client';
import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { firebaseManager } from '@/lib/firebase-manager';
import { UploadCloud, File, ListChecks, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';


export default function BulkUploadPage() {
    const [files, setFiles] = useState<File[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [results, setResults] = useState<{ successCount: number, errorCount: number, errors: string[] } | null>(null);
    const { toast } = useToast();

    const onDrop = useCallback((acceptedFiles: File[]) => {
        setResults(null);
        if (acceptedFiles.length > 0) {
            const excelFile = acceptedFiles[0];
            if (excelFile.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || excelFile.type === 'application/vnd.ms-excel') {
                setFiles([excelFile]);
            } else {
                toast({
                    title: 'Archivo no válido',
                    description: 'Por favor, sube un archivo de Excel (.xlsx).',
                    variant: 'destructive',
                });
            }
        }
    }, [toast]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        },
        maxFiles: 1,
    });

    const handleUpload = async () => {
        if (files.length === 0) {
            toast({ title: 'No hay archivo', description: 'Por favor, selecciona un archivo para subir.', variant: 'destructive' });
            return;
        }

        setIsUploading(true);
        setProgress(10);
        setResults(null);

        const file = files[0];
        const reader = new FileReader();

        reader.onload = async (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                setProgress(25);

                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames.find(name => name.toLowerCase() === 'encuestas_ergonomia');

                if (!sheetName) {
                    throw new Error("No se encontró la hoja 'encuestas_ergonomia' en el archivo de Excel.");
                }
                
                const worksheet = workbook.Sheets[sheetName];
                const json_data = XLSX.utils.sheet_to_json(worksheet);
                setProgress(50);

                if (json_data.length === 0) {
                    throw new Error("La hoja de cálculo está vacía.");
                }

                toast({ title: "Procesando...", description: `Se encontraron ${json_data.length} registros. Validando datos.` });
                const uploadResults = await firebaseManager.bulkUploadSurveys(json_data);
                
                setResults(uploadResults);

                if (uploadResults.successCount > 0) {
                    toast({ title: 'Carga completada', description: `${uploadResults.successCount} encuestas fueron subidas exitosamente.` });
                }
                if (uploadResults.errorCount > 0) {
                     toast({ title: 'Hubo errores', description: `Se encontraron ${uploadResults.errorCount} errores. Revisa los detalles.`, variant: 'destructive' });
                }


            } catch (error: any) {
                toast({ title: 'Error al procesar el archivo', description: error.message, variant: 'destructive' });
                setResults({ successCount: 0, errorCount: files.length, errors: [error.message] });
            } finally {
                setIsUploading(false);
                setProgress(100);
            }
        };

        reader.readAsArrayBuffer(file);
    };

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><UploadCloud /> Carga Masiva de Encuestas</CardTitle>
                    <CardDescription>Sube un archivo de Excel para añadir múltiples registros de encuestas al sistema de una sola vez.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div
                        {...getRootProps()}
                        className={`p-10 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${
                            isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                        }`}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                             <UploadCloud className="w-12 h-12" />
                            {isDragActive ? (
                                <p>Suelta el archivo aquí...</p>
                            ) : (
                                <p>Arrastra y suelta un archivo .xlsx aquí, o haz clic para seleccionarlo.</p>
                            )}
                            <p className="text-xs">El archivo debe contener una hoja llamada 'encuestas_ergonomia'.</p>
                        </div>
                    </div>

                    {files.length > 0 && (
                        <div className="mt-4">
                            <h4 className="font-semibold mb-2">Archivo seleccionado:</h4>
                            <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
                                <File className="w-6 h-6 text-primary" />
                                <span className="font-medium">{files[0].name}</span>
                                <Badge variant="secondary">{(files[0].size / 1024).toFixed(2)} KB</Badge>
                            </div>
                        </div>
                    )}
                    
                    <Button onClick={handleUpload} disabled={isUploading || files.length === 0} className="w-full">
                        {isUploading ? 'Procesando...' : 'Iniciar Carga'}
                    </Button>

                    {isUploading && <Progress value={progress} className="w-full mt-4" />}

                    {results && (
                        <div className="mt-6 space-y-4">
                            <h3 className="text-lg font-semibold">Resultados de la Carga</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Alert variant={results.successCount > 0 ? "default" : "default"} className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
                                    <CheckCircle2 className="h-4 w-4 !text-green-600" />
                                    <AlertTitle className="text-green-800 dark:text-green-300">Cargas Exitosas</AlertTitle>
                                    <AlertDescription className="text-green-700 dark:text-green-400">
                                        {results.successCount} registros fueron creados o actualizados.
                                    </AlertDescription>
                                </Alert>
                                <Alert variant={results.errorCount > 0 ? "destructive" : "default"} >
                                    <AlertTriangle className={cn("h-4 w-4", results.errorCount > 0 && "!text-destructive")} />
                                    <AlertTitle>Errores Encontrados</AlertTitle>
                                    <AlertDescription>
                                        Se encontraron {results.errorCount} problemas.
                                    </AlertDescription>
                                </Alert>
                            </div>

                            {results.errors.length > 0 && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-destructive text-base">Detalles de Errores</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="list-disc pl-5 space-y-1 text-sm text-destructive">
                                            {results.errors.map((error, index) => (
                                                <li key={index}>{error}</li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><ListChecks />Instrucciones y Formato</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-4">
                    <p>Para asegurar una carga exitosa, por favor sigue estas indicaciones:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                        <li>El archivo debe ser de formato Excel (.xlsx).</li>
                        <li>El archivo debe contener una hoja con el nombre exacto: <strong>encuestas_ergonomia</strong>.</li>
                        <li>La primera fila de la hoja debe contener los encabezados de las columnas.</li>
                        <li>Las columnas deben coincidir con las especificadas. El orden no es importante, pero sí el nombre exacto del encabezado.</li>
                    </ol>
                    <p>Columnas requeridas: <strong>ID_Encuesta</strong>, <strong>EmpresaNombre</strong>, <strong>AreaTrabajo</strong>, <strong>AsociadoNombre</strong>, <strong>PuestoTrabajo</strong>, <strong>Genero</strong>, <strong>Edad</strong>, etc.</p>
                     <p className="text-xs text-muted-foreground">Nota sobre las respuestas Sí/No: Cualquier variación de "si" (Si, si, SI) será aceptada. Cualquier otro valor se interpretará como "no".</p>
                </CardContent>
            </Card>
        </div>
    );
}
