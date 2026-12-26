import { FormSkeleton } from "@/components/admin/grafito/ui";

// Formulario fantasma mientras llega la pantalla de alta o edicion.
// Tambien evita que se vea el loading de la carpeta de arriba (por ejemplo la tabla de Vehiculos).
export default function Loading() {
  return <FormSkeleton />;
}
