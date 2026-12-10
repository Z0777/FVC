# Breeding Pipeline: guía maestra de implementación

Esta guía cubre todo el sistema: SharePoint, flujos y la app completa (7 fases), en el orden en que se arma.

## Una sola pantalla

La app tiene **una sola pantalla: `scrMain`**. No copias nada de otra app; el Greenhouse Planner se arma dentro de la misma pantalla.

| Qué | Dónde vive |
|---|---|
| Encabezado, menú y 4 secciones (`secStatus`, `secSummary`, `secPlan`, `secConfig`) | Dentro de `conApp → conBody`. Solo se muestra la sección del menú elegido. |
| Ventanas emergentes (popups) | Directo en `scrMain`, encima de todo. |
| Lógica (botones auxiliares `btn…` de 1×1 px) | Directo en `scrMain`. Están **visibles** porque `Select()` no funciona sobre botones ocultos (error E13). |

En el Planner reutilicé tus fórmulas probadas de scrPlan (btnRecalcular, btnAgrupar, btnAuto, btnKPI, btnGuardar, btnAsignarManual y el mover de drpMover), y les agregué:
- el plan por periodos;
- las plantas restantes al asignar a mano;
- la selección para asignación automática.

```
scrMain
├─ btnCargar … btnConfAplicar        (≈55 botones auxiliares 1×1, al fondo)
├─ conApp (contenedor vertical)
│   ├─ conHeader   lblSeccion · btnSitio · btnAnio · btnMisSol · btnNewReq · btnAvatar
│   ├─ galMenu     Pipeline status · Summary · Greenhouse Planner · Configuration
│   └─ conBody     secStatus · secSummary · secPlan · secConfig
├─ cntPopAnio, cntPopSitio, cntPopSiembra                     (fase 1)
├─ cntPopCols, cntPopXls, cntPopLab                            (fase 2)
├─ cntPopSet, cntPopNewSet                                     (fase 3)
├─ cntPopReq, cntPopMisSol                                     (fase 4)
├─ cntPopGh, cntPopManual, cntPopResto, cntPopInv              (fase 5)
├─ cntPopOvr, cntPopCampo, cntPopMail                          (fase 6)
└─ cntPick, cntPopTexto, cntPopRango, cntPopNum, cntConfirm    (fase 7, SIEMPRE al final)
```

---

## PARTE A · SharePoint y flujos

Todo está en `1_SharePoint_y_Flujos/Flujos_Power_Automate_paso_a_paso.md`.

1. **Flujo 1 · PIPE_CopiarLista:** copia DATASUMMARY1 de tu sitio personal a Proyecto-usuarios.
2. **Flujo 2 · PIPE_CrearListas:**
   - crea CFG_ETAPAS, CFG_CATALOGOS, CFG_COLUMNAS, CFG_CAMPOS, CFG_CORREOS y LOG_CARGA;
   - agrega columnas nuevas a DATASUMMARY1, SOLICITUDESPA1, PLN_INVERNADEROS y PLN_Parametros;
   - carga la configuración inicial.
3. Llena a mano lo que el flujo 2 no sabe (está al final de esa sección): familia, color y orden por cultivo; bloque, tipo y sitio por invernadero; `VentTras` y `Criterio` en PLN_Config.
4. **Flujo 3 · PIPE_ImportExcel** + script **LimpiarExcel**.
5. **Flujo 4 · PIPE_ExportXlsx** + script **EscribirExcel** + `Plantilla.xlsx`.
6. **procesos01:** quita DATASUMMARY1 vieja y agrega la de Proyecto-usuarios (paso *Cambio en procesos01* del flujo 1). Haz lo mismo en los flujos que usan DATASUMMARY1.

---

## PARTE B · La app

### B1. Crear la app y configurarla para que sea responsiva
1. **Power Apps → + Crear → Aplicación de lienzo en blanco → formato Tableta**, nombre `Breeding Pipeline`.
2. **Configuración → Pantalla:** desactiva **Escalar para ajustar**, **Bloquear relación de aspecto** y **Bloquear orientación**. Sin esto la app no se adapta al teléfono.
3. **Configuración → General → Límite de filas de datos:** `2000`.
4. **Configuración → Próximas características:** debe estar activa la **barra de fórmulas de Power Fx** (la necesitas para *Ver código / Pegar*).

### B2. Orígenes de datos (panel **Datos → Agregar datos**)
- **SharePoint · Proyecto-usuarios:** DATASUMMARY1, SOLICITUDESPA1, EXPORT-IMPORT, Global Shipping Requests, CFG_ETAPAS, CFG_CATALOGOS, CFG_COLUMNAS, CFG_CAMPOS, CFG_CORREOS, LOG_CARGA.
- **SharePoint · sitio donde estén:** PLN_VCR, PLN_Ciclos, PLN_Asignacion, PLN_INVERNADEROS, PLN_Parametros, PLN_Config.
- **Office 365 Outlook** (el correo de New request).
- **Power Automate:** **PIPE_ExportXlsx**.

Revisa que cada lista aparezca **una sola vez**. Si ves, por ejemplo, `DATASUMMARY1_1`, quita las dos y agrégala de nuevo (E6).

### B3. Fórmulas de la app (barra de fórmulas, en español)
1. Selecciona **App** → propiedad **Formulas** → pega `2_PowerApps/Fase0_App_Formulas_ES.txt`. Cambia la URL de `nfUrlCargas`.
2. **App → OnStart** → pega `Fase0_App_OnStart_ES.txt`, sin las 2 líneas comentadas del final.
3. Cambia el nombre de **Screen1** a **scrMain** y configura:
   - `Fill` = `ColorValue(nfCol.Bg)`
   - `OnVisible` = `If(!varCargado; Set(varCargado; true);; Select(btnCargar))`

### B4. Pegar el YAML: siempre por la Vista de árbol
Abre el archivo `.yaml` en el Bloc de notas → **Ctrl+A** → **Ctrl+C**. En la **Vista de árbol**, selecciona el destino → **…** → **Pegar** (o Ctrl+V).

- **“EN scrMain”**: selecciona la pantalla **scrMain**.
- **“EN conBody”**: despliega `conApp` y selecciona el contenedor **conBody**.

El YAML viene con `,` y `;`, que es el formato de *copiar y pegar código*. Power Apps lo convierte solo a `;` y `;;`.

| Orden | Archivo | Dónde se pega |
|---|---|---|
| 1 | Fase1_A_Pantalla | scrMain |
| 2 | Fase1_B_PipelineStatus | **conBody** |
| 3 | Fase1_C_Popups | scrMain |
| 4 | Fase2_A_Botones | scrMain |
| 5 | Fase2_B_Summary | **conBody** |
| 6 | Fase2_C_Popups | scrMain |
| 7 | Fase3_A_Botones | scrMain |
| 8 | Fase3_C_PopupSet_NewSet | scrMain |
| 9 | Fase4_A_Botones | scrMain |
| 10 | Fase4_C_NewRequest_MyRequests | scrMain |
| 11 | Fase5_A_Botones | scrMain |
| 12 | Fase5_B_GreenhousePlanner | **conBody** |
| 13 | Fase5_C_Popups | scrMain |
| 14 | Fase6_A_Botones | scrMain |
| 15 | Fase6_B_Configuration | **conBody** |
| 16 | Fase6_C_Popups | scrMain |
| 17 | Fase7_A_Botones | scrMain |
| 18 | **Fase7_C_PopupsComunes** | scrMain, **siempre el último** (el selector debe quedar encima de todo) |

**Mientras pegas vas a ver errores**, porque cada fase llama botones de las siguientes. Por ejemplo, `btnSumBuild` aparece en rojo hasta pegar la fase 2. Es normal. **Pega las 18 partes y después revisa el Comprobador de aplicaciones (ícono del estetoscopio).** Cuando todo está pegado, solo deben quedar los errores que se deben a tus columnas (tabla B6).

Al terminar: **Archivo → Guardar**, cierra el editor y vuelve a abrirlo para que corran OnStart y OnVisible.

### B5. Qué probar en cada fase
1. **Pipeline status:**
   - aparecen los KPI y la línea de tiempo;
   - cambia de familia;
   - el popup de año con rango de fechas mueve la ventana;
   - al tocar un número de Sowing se abre la lista de VCR;
   - al tocar otra etapa te lleva al Summary filtrado.
2. **Summary:**
   - vista de tarjetas y de tabla;
   - filtros en el encabezado de cada columna (lista, texto o rango);
   - Current stage junto con el rango del año;
   - Columns con None / Default / All;
   - descarga a Excel y Lab samples.
3. **Popup del set:** edita un campo y confirma que se guarda en DATASUMMARY1 y que las fechas Expected se recalculan. Prueba también New Set con VCR y sin VCR.
4. **New request:**
   - el rango de fechas es el mismo del año;
   - “Apply to all” y cambios por fila;
   - guarda y llega el correo;
   - adjunta archivos en todas las filas o por set;
   - revisa My requests.
5. **Greenhouse Planner:**
   - Initial plan (sin Set) y Real plan;
   - ventana del invernadero: mover, cambiar plantas y quitar;
   - Greenhouses → Edit con periodos;
   - VCR requests: selección por grupo, asignación automática y manual, y el aviso de plantas restantes;
   - Save.
6. **Configuration:** cambia los días de una etapa, agrega un catálogo, Workflow de un FTS Program, activa o desactiva columnas por familia, parámetros y correos.
7. **Teléfono:** abre la app en el celular:
   - el menú cabe en una fila;
   - los KPI quedan en 2 columnas;
   - las tablas y la línea de tiempo se desplazan de lado;
   - los popups ocupan la pantalla completa.

### B6. Supuestos sobre tus columnas: revisa si algo sale en rojo
| Supuesto | Si no es así |
|---|---|
| DATASUMMARY1: Crop, CropFamily, Status, MCT, Program, TrialIntent, Generation, OperationType y WorkflowType son de tipo **Elección** (`.Value`). Season, GenGen, Greenhouse, Nursery, PEA y VCR son **texto**. | En `btnCargar` (fórmula colSets), quita o agrega `.Value` en esa columna. |
| PLN_VCR.CropName es **texto**. | Usa `v.CropName.Value` en `btnCargar` y `btnRecalcular`. |
| SOLICITUDESPA1: RequestTypes, Plates, Packets, Net_Weight, 'Forcast ID' y Comment son **texto** (como en procesos01). | Ajusta solo ese campo en `btnReqGuardar`. |
| EXPORT-IMPORT para Envio de semillas usa `PACKETS`, `TrialIntent` y `Request_ID`, igual que tu btnGuardarLineasExp. | Usa los mismos nombres que tu procesos01. |

---

## Errores de proyectos anteriores y cómo se evitaron aquí
| # | Error | Qué se hizo |
|---|---|---|
| E1 | Acciones dentro de un `If` que no se ejecutan (`;` en vez de `;;`) | En YAML se usa `;` y Power Apps lo convierte a `;;`. Si editas a mano, cada acción de una rama se separa con `;;`. |
| E2 | “No se puede ejecutar en el mismo origen que usa ForAll” | Todos los `ForAll` recorren colecciones locales (colLabIds, colReqFilas, colReqGuardadas…). |
| E3/E12 | Columnas que no existen o con otro nombre | Los Patch usan los nombres internos de tus fórmulas (procesos01, scrPipelineMain y scrPlan) y las columnas nuevas del Flujo 2. |
| E5/E6 | Columnas viejas en caché o listas duplicadas | Después de cambiar una lista: quítala del panel Datos y agrégala de nuevo. |
| E7 | Elección mezclada con `Blank()` | Para Elección hay un Patch aparte cuando el valor está vacío y otro con `{Value: …}`. |
| E8 | `Switch`/`If` con tipos mezclados | Cada `Switch` devuelve un solo tipo: hay accesores separados para texto, fecha y número. |
| E9 | `"#,##0"` mostraba “30,00.00” | Todos los formatos numéricos usan `"[$-en-US]#,##0"`, también en el código de scrPlan. |
| E10 | Variables de fecha pegadas a `Today()` | El rango vive en varRngD y varRngH y solo lo cambia el popup del año. |
| E11 | Correos escritos en los botones | Se leen de CFG_CORREOS; la pestaña Configuration → Emails los administra. |
| E13 | `Select()` sobre botones ocultos no hace nada | Los botones auxiliares están visibles, miden 1×1 y son transparentes. **No pongas `Visible: false`.** |
| E14 | Delegación | Las cargas usan `StartsWith` o `=` sobre columnas indexadas; si un año pasa de 2000 sets, avisa y puedes filtrar por season. |
| E15 | GroupBy/Ungroup inestables | El código nuevo usa `Distinct` + `ForAll` y `Collect` dentro de `ForAll`. Solo se conserva el GroupBy de tu btnKPI, que ya funcionaba. |
| E16 | Flujo que no responde a la app | El flujo 4 termina con *Responder a una aplicación…*. Si lo cambias, quítalo y vuelve a agregarlo en la app. |
| E17 | Script que falla | Los scripts se guardan con la misma cuenta del flujo y la biblioteca está en SharePoint. |
| — | Fechas que se corren un día | La carga de Excel envía las fechas a las 12:00 UTC. |
| — | Picker detrás de otro popup | Los popups comunes se pegan al final (orden 18). |

## Si algo falla
| Síntoma | Revisa |
|---|---|
| No carga nada al abrir | Que `scrMain.OnVisible` llame a `Select(btnCargar)` y que `btnCargar` esté **visible**. |
| Pipeline status vacío | CFG_ETAPAS con datos (Flujo 2), y Familia y Orden llenos en PLN_Parametros. |
| Summary sin columnas | CFG_COLUMNAS con datos y al menos una columna con *PorDefecto = Sí*. |
| Planner sin invernaderos | PLN_INVERNADEROS.Sitio vacío o igual a `Salama Station`, y Codigo y CapacidadPlantas llenos. |
| El correo no sale | Conector Office 365 Outlook agregado y CFG_CORREOS con grupos activos. |
| Excel no descarga | Flujo 4 agregado a la app con el nombre `PIPE_ExportXlsx` y que exista `Plantilla.xlsx`. |
