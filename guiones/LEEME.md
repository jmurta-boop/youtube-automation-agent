# Guiones listos para producir

Pon aquí tus guiones como archivos `.txt`. El programa los narra tal como están escritos, sin pedirle a la IA que los reescriba.

Este repositorio es público, así que git ignora todo lo que pongas en esta carpeta, salvo este archivo y `ejemplo.txt`. Tus guiones quedan solo en tu computador y no se suben a GitHub.

## Cómo usarlos

Revisa que el archivo se lea bien (no necesita claves ni gasta nada):

```bash
node bin/cli.js script-check guiones/01-star-dust.txt
```

Produce el video (usa tu voz configurada y, si las hay, imágenes de IA):

```bash
node bin/cli.js create --script-file guiones/01-star-dust.txt --style story
```

El video queda en `data/videos/` y en el panel (`npm start`) con estado "needs review". Un video hecho desde un archivo nunca se programa ni se publica solo: siempre espera que lo apruebes en el panel.

Si quieres corregir el texto en el panel antes de generar audio e imágenes, agrega `--review-script`.

## Formato

```text
Las notas antes del título no se leen.

# Título del video (hasta 100 caracteres)

## Gancho
Las primeras frases (hasta 1.000 caracteres). Obligatorio.

## Introducción
Opcional, hasta 3.000 caracteres.

## Cualquier otro título
Cada título nuevo es una parte narrada (de 1 a 12 partes, hasta 8.000 caracteres cada una).

## Cierre
Opcional, hasta 3.000 caracteres.

## Llamado
Opcional: la invitación a suscribirse (hasta 1.000 caracteres).
```

- Una línea que está entera entre corchetes, como `[Imagen: la cordillera nevada.]`, es una indicación de imagen y no se narra.
- Los párrafos se separan con una línea en blanco.
- También sirven los títulos en inglés: `Hook`, `Introduction`, `Conclusion`, `CTA`.

## Antes de publicar

- Si usas los Guiones 1 a 5, los guiones mencionan el nombre de canal "Latitud Oculta". Si eliges otro nombre, cámbialo en el gancho, la introducción y el llamado.
- Cada guion tiene datos marcados para confirmar en su documento original. Revísalos antes de publicar.
