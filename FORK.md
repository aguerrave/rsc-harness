# Distribución propia de rsc

Origen: https://github.com/aguerrave/rsc-harness
Upstream: https://github.com/ericrisco/rsc-harness
Base: v4.2.3 (03681b890fcb5e631338f60ee056c86df2f05feb). Fork anterior: v4.2.2-aguerrave.1.
Versión propia: 4.2.3-aguerrave.1. Referencia de distribución: v4.2.3-aguerrave.1.

## Instalar o sincronizar
`npx --yes --package=github:aguerrave/rsc-harness#v4.2.3-aguerrave.1 rsc sync --target claude,codex,cursor`

## Skills propias
- idempiere-implementation: implantación contractual y funcional.
- idempiere-plugins: Java, OSGi, factories y 2Pack.
- idempiere-deployment: instalación, despliegue y verificación del runtime.
- idempiere-plugin-compiler: compilar plugins con Tycho o plugin-builder, sin asumir Docker.
- idempiere-integration-test: pruebas JUnit 5 contra iDempiere real (AbstractTestCase).
- idempiere-jasper-report-bundle: reportes Jasper empaquetados en el bundle y registrados por 2Pack.
- idempiere-freemarker-print-template: plantillas FreeMarker (AD_PrintTemplate), solo iDempiere 13+.
- idempiere-osgi-framework-listener: reaccionar al arranque completo del contenedor OSGi.
- idempiere-jenkinsfile-developer: Jenkinsfile para plugins con agente nativo.
- idempiere-2pack: empaquetar, importar y depurar 2Pack (AD_Package_Imp, AD_Package_Imp_Detail).

Se instalan explícitamente, no en todos los perfiles genéricos. No se añaden a proyectos ajenos a iDempiere.

## Fuentes upstream de las skills iDempiere
`upstream/idempiere-sources.json` fija cada fuente (repo, commit, licencia y qué skills la siguen). `node scripts/idempiere-upstream.js` la clona en un temporal y reporta lo que cambió desde el pin, incluido si apareció un archivo de licencia. Sale con código 1 si hay algo que revisar. Tras revisar y adaptar, se registra la decisión en rsc-brain (`alge-idempiere`, tema `skills-upstream-sync`) y se actualiza el pin con `--bump <id>`.

No se copia contenido de fuentes sin licencia. `hengsin/idempiere-skills` (11 skills de plugins) sigue sin licencia y no se importa. `muriloht/idempiere-print-template` incorporó GPL-2.0-or-later; se revisa como fuente, sin copiar el motor a esta distribución MIT. Las plantillas Java derivan de ejemplos GPL-2.0 de iDempiere y conservan su cabecera GPL-2.0; el texto de las skills es MIT.

En Codex, la copia nativa `.agents/skills/<id>/` incluye `assets/`, `references/` y `scripts/` de la skill, porque el cuerpo los cita por ruta relativa.

## Política de actualizaciones
El arranque no descarga actualizaciones ni consulta npm upstream. La distribución está fijada a la referencia publicada del fork. upgrade usa el fork; una nueva release requiere revisar cambios de upstream, ejecutar las pruebas y publicar otra referencia. .rsc.json registra el repositorio y ref de origen. El recibo de onboarding anterior se conserva como evidencia histórica, no como mecanismo de actualización.

## Credenciales
GitHub SSH usa git-aguerrave para publicar como aguerrave. No se guardan claves ni datos privados en este repositorio.

## Revisión de mantenimiento 2026-11-26
Base upstream4.2.1; empaquetado incluye upstream/idempiere-sources.json para que el comprobador instalado funcione. Fuentes revisadas y pins actualizados; compilador/Jenkins sin cambios en sus rutas revisadas. Nuestro destino es13;14esdesarrollocomunitario. 2Pack documenta JSON/YAML condicionado al core real. FreeMarker distingue interfaces disponibles en13 de motor beta actual orientadoa14; nunca transferir evidencia entre ambientes. Las pruebas de skills son de contratos/documentación, no despliegues ERP.

## Revisión de mantenimiento 2026-12-01

- rsc-harness v4.2.2 actualiza la URL de comprobación de MiniMax China. Se revisó el cambio en el diff local. El paquete del fork incluye `upstream/idempiere-sources.json` y `FORK.md`.
- iDempiere 13 sigue siendo el destino del proyecto. El pin de `release-13` sigue en `0d06b456`. Las ramas fijadas de hengsin-skills (`a7ec5db8`), hengsin-examples (`3ce46a29`), carl0gonzalez-skills (`8a12d2af`) y muriloht-print-template (`b0789892`) coinciden con sus pins en la caché local. Se mantienen las decisiones de licencia y reutilización.
- iDempiere 14 (desarrollo comunitario). La revisión de `a50652dc..5228e70c` no mostró cambios en `AGENTS.md`, `.agents/skills` ni en los archivos de licencia. El pin de seguimiento de `master` avanza como revisado sin impacto en las skills. El rango incluye cambios comunitarios de 2Pack, impresión, Redis y arranque fuera de esas rutas. La caché carece de blobs para revisar el diff de implementación de 2Pack comunitario. No se incorporó ninguna capacidad de ese rango a las skills.
- Se conservaron los scripts y las definiciones de hooks. Las referencias a la versión anterior que están incrustadas en esos scripts se conservan hasta su revisión por separado.

## Revisión de mantenimiento 2026-12-02

- Se integró rsc-harness v4.2.3 desde el diff local. La recuperación excepcional de revisión conserva la autorización del propietario y la revisión independiente del commit corregido. Los comandos de instalación y actualización apuntan a la referencia del fork. El paquete incluye `upstream/idempiere-sources.json` y `FORK.md`.
- iDempiere 13 sigue siendo el destino del proyecto. Se verificaron en caché los pins sin cambios de `release-13` (`0d06b456`), hengsin-skills (`a7ec5db8`), hengsin-examples (`3ce46a29`), carl0gonzalez-skills (`8a12d2af`) y muriloht-print-template (`b0789892`). Se mantienen sus decisiones de licencia y reutilización.
- iDempiere 14 (desarrollo comunitario). El rango `5228e70c..dab11212` deja intactos `AGENTS.md`, `.agents/skills`, `LICENSE.md` y `license.html`. IDEMPIERE-7220 ajusta la obtención de conexiones JDBC y añade cobertura para el aislamiento y los fallos de configuración. Se avanza el pin de `master` como revisado sin impacto en las skills del proyecto.
- Los hooks locales y los scripts protegidos se conservaron. La versión upstream cambia los campos de los hooks Codex que genera el instalador. La reconciliación con los hooks ya aprobados queda pendiente de revisión separada.

## Candidato aislado de cierre sobre4.2.3 —2026-12-02

Sin cambiar versión/ref publicada ni activar. Provenance por asset y licencias completas, watcher contextual, Cursor con descripción semántica/rutas .rsc/skills, converter offline seguro y smoke JUnit honesto. Java17 es requisito13. No importar material sin licencia ni motor14 en13. Revisar evidencia antes de publicar/adoptar.

Aclaración de licencia del candidato: la descripción anterior de una distribución uniformemente MIT queda corregida por MIT AND GPL-2.0-or-later para la colección. El motor externo no se copia. La atribución de cada asset y los textos completos viajan con las copias nativas.

Integración aislada: se conserva commit automático c69818f7c8b3b321d4d03e52c00eb9b3540ff2a6 y toda su bitácora. No se publica ni concede confianza. Los cambios de4.2.3 en review ledger y entrega Claude no son cambios del ERP13.

## Portable isolated test dependencies

The source acceptance suite uses a pinned external cache; no JAR belongs in the repository or tarball. Set RSC_IDEMPIERE_TEST_CONFIG to a JSON config with schema_version1 and absolute cache_root, or provision ~/.config/iqp-maintenance/test-dependencies.json. Repository upstream/idempiere-test-dependencies.json owns version/SHA/size; the config only locates the cache. Run npm run idempiere:test-deps, then node scripts/idempiere-acceptance.js --run-isolated. Missing/configured-wrong/corrupt dependencies fail with exit2 before Java execution. No fallback to .closure-libs and no automatic download. Future pinned versions use their own versioned path in the same cache. This is standalone template testing, not enabling renderer14 for13.
