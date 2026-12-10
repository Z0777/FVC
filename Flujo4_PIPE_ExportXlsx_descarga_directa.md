# FLUJO 4 · PIPE_ExportXlsx (botón ⤓ Excel → se descarga directo en la PC)

El usuario da clic y el Excel llega a su carpeta **Descargas**. No tiene que buscar nada en SharePoint.

Power Apps no puede crear un `.xlsx` por sí solo, así que el flujo lo arma en una **biblioteca temporal oculta**. La app lo descarga con `Download()` y el mismo flujo **borra el archivo 10 minutos después**. En SharePoint no queda nada guardado.

### A. Preparación (una sola vez)
1. **Biblioteca temporal:** en Proyecto-usuarios → **+ Nuevo → Biblioteca de documentos** → nombre **`TempExport`**.
   - En su configuración → **Configuración de la lista → Nombre, descripción y navegación**: **Mostrar en la navegación del sitio = No**.
   - La biblioteca hereda los permisos del sitio: los usuarios de la app necesitan al menos **lectura**.
2. **Plantilla:** sube a la raíz de **TempExport** un Excel vacío con el nombre **`Plantilla.xlsx`**. Esta plantilla nunca se borra.
3. **Office Script:** en Excel para la web → **Automatizar → Nuevo script** → pega `EscribirExcel.ts` → guárdalo como **EscribirExcel**, con la misma cuenta del flujo.

### B. El flujo (instantáneo)
1. **Cuando Power Apps llama a un flujo (V2)** → **+ Agregar una entrada** → **Texto** → nombre **`Datos`**.
2. **Obtener contenido de archivo mediante ruta de acceso** (SharePoint) → nombre `Plantilla`
   - Sitio: Proyecto-usuarios
   - Ruta del archivo: `/TempExport/Plantilla.xlsx`
3. **Crear archivo** (SharePoint) → nombre **`Crear_archivo`**
   - Sitio: Proyecto-usuarios
   - Ruta de la carpeta: `/TempExport`
   - Nombre de archivo **fx**: `concat(json(triggerBody()?['text'])?['nombre'], '_', substring(guid(), 0, 6), '.xlsx')` (el código al final evita choques si dos personas descargan a la vez)
   - Contenido del archivo: rayo → **Contenido del archivo** de *Plantilla*
4. **Ejecutar script** (Excel Online (Empresa))
   - Ubicación: Proyecto-usuarios · Biblioteca de documentos: **TempExport**
   - Archivo: rayo → **Id** de *Crear_archivo*
   - Script: **EscribirExcel**
   - `datosJson`: rayo → **Datos**
5. **Responder a una aplicación o flujo de Power Apps** → **+ Agregar una salida** → **Texto** → nombre **`url`** → valor **fx**:
   ```
   concat('https://TU-TENANT.sharepoint.com/sites/Proyecto-usuarios', replace(body('Crear_archivo')?['Path'], ' ', '%20'), '?download=1')
   ```
   El `?download=1` hace que el navegador **descargue** el archivo en lugar de abrirlo en Excel Online.
6. **Retraso** (Programación → *Retraso*) → Recuento `10` · Unidad **Minuto**. Le da tiempo a la descarga.
7. **Eliminar archivo** (SharePoint)
   - Sitio: Proyecto-usuarios
   - Identificador de archivo: rayo → **Id** de *Crear_archivo*
   - **Configuración → Ejecutar después**: marca **Se realizó correctamente**, **Ha fallado**, **Se omitió** y **Se agotó el tiempo de espera**. Así el archivo se borra aunque el script o la respuesta fallen.
8. **Guardar.**

**Importante:** el flujo sigue corriendo después de *Responder*. Power Apps recibe la URL de inmediato y no espera los 10 minutos.

### C. En Power Apps
1. **Acción → Power Automate → Agregar flujo → PIPE_ExportXlsx.** Si ya lo habías agregado y cambiaste entradas o salidas, quítalo y agrégalo otra vez (E16).
2. El botón ya llama a `Download(...)`. Si pegaste la fase 2 antes de este cambio, reemplaza la fórmula:

**Control:** `btnXlsGenerar` · **Tipo:** Botón (auxiliar 1×1) · **Ubicación:** `scrMain` · **Propiedad:** `OnSelect`
```
With({rows: If(varXlsTodo; colSumF; Filter(colSumF; ID in colSumSel.ID))};
    Set(varXlsJson;
        "{""nombre"":""Summary_" & varAnio & "_" & Text(Now(); "yyyymmdd_hhmm") & """,""h"":[" & Concat(colVisColsF; JSON(Etiqueta); ",") & "],""r"":[" &
        Concat(rows As r; "[" & Concat(colVisColsF As c; JSON(If(c.Fam = "all" || c.Fam = r.Fam || c.Fam = r.Crop; Switch(c.K; "VCR"; r.VCR; "SetName"; r.SetName; "Field"; r.Field; "Rank"; r.Rank; "Season"; r.Season; "Crop"; r.Crop; "MCT"; r.MCT; "Program"; r.Program; "TrialIntent"; r.TrialIntent; "Generation"; r.Generation; "GenGen"; r.GenGen; "OperationType"; r.OperationType; "Status"; r.Status; "CycleLength"; Text(r.CycleLength); "Remarks"; r.Remarks; "PlantsRequired"; Text(r.PlantsRequired); "Nursery"; r.Nursery; "NurseryTime"; Text(r.NurseryTime); "Greenhouse"; r.Greenhouse; "PlantsTransplanted"; Text(r.PlantsTransplanted); "PEA"; r.PEA; "EarliestStartDate"; Text(r.EarliestStartDate; "[$-es]dd/mm/yyyy"); "LatestStartDate"; Text(r.LatestStartDate; "[$-es]dd/mm/yyyy"); "SowingPlan"; Text(r.SowingPlan; "[$-es]dd/mm/yyyy"); "SowingMaleReal"; Text(r.SowingMaleReal; "[$-es]dd/mm/yyyy"); "SowingFemReal"; Text(r.SowingFemReal; "[$-es]dd/mm/yyyy"); "GermPct"; Text(r.GermPct); "TissuePreReal"; Text(r.TissuePreReal; "[$-es]dd/mm/yyyy"); "TransplantExp"; Text(r.TransplantExp; "[$-es]dd/mm/yyyy"); "TransplantReal"; Text(r.TransplantReal; "[$-es]dd/mm/yyyy"); "DDS"; Text(r.DDS); "PolStartExp"; Text(r.PolStartExp; "[$-es]dd/mm/yyyy"); "PolStartReal"; Text(r.PolStartReal; "[$-es]dd/mm/yyyy"); "PolEndExp"; Text(r.PolEndExp; "[$-es]dd/mm/yyyy"); "PolEndReal"; Text(r.PolEndReal; "[$-es]dd/mm/yyyy"); "Attempts"; Text(r.Attempts); "HarvestFirstExp"; Text(r.HarvestFirstExp; "[$-es]dd/mm/yyyy"); "HarvestFirstReal"; Text(r.HarvestFirstReal; "[$-es]dd/mm/yyyy"); "HarvestLastExp"; Text(r.HarvestLastExp; "[$-es]dd/mm/yyyy"); "HarvestLastReal"; Text(r.HarvestLastReal; "[$-es]dd/mm/yyyy"); "CycleLengthReal"; Text(r.CycleLengthReal); "CompositeSampling"; Text(r.CompositeSampling; "[$-es]dd/mm/yyyy"); "ProcessingReal"; Text(r.ProcessingReal; "[$-es]dd/mm/yyyy"); "PostHarvFinish"; Text(r.PostHarvFinish; "[$-es]dd/mm/yyyy"); "PostHarvTime"; Text(r.PostHarvTime); "FNSC"; Text(r.FNSC); "Mapped"; r.Mapped; "FruitCount"; Text(r.FruitCount); "FRNUM"; r.FRNUM; "PlantsToHarvest"; Text(r.PlantsToHarvest); "AreaM2"; Text(r.AreaM2); "AreaHas"; Text(r.AreaHas); "GrSemilla"; Text(r.GrSemilla); "KlsSemilla"; Text(r.KlsSemilla); "SourceSet"; r.SourceSet; "HARVINS"; r.HARVINS; "Modulo"; r.Modulo; "Linea"; r.Linea; "MASSampling"; Text(r.MASSampling; "[$-es]dd/mm/yyyy"); "MASShipment"; Text(r.MASShipment; "[$-es]dd/mm/yyyy"); "MASResults"; Text(r.MASResults; "[$-es]dd/mm/yyyy"); "MASSelection"; Text(r.MASSelection; "[$-es]dd/mm/yyyy"); "HandOff"; r.HandOff; "DDSS"; Text(r.DDSS); "SowingDateHO"; Text(r.SowingDateHO; "[$-es]dd/mm/yyyy"); "GermcountPct"; Text(r.GermcountPct); "PIPAA"; Text(r.PIPAA; "[$-es]dd/mm/yyyy"); "ReciboUVG"; Text(r.ReciboUVG; "[$-es]dd/mm/yyyy"); "EnvioToBRFV"; Text(r.EnvioToBRFV; "[$-es]dd/mm/yyyy"); "ReciboToBRFV"; Text(r.ReciboToBRFV; "[$-es]dd/mm/yyyy"); "ToBRFVResult2"; r.ToBRFVResult2; "FPPO"; Text(r.FPPO; "[$-es]dd/mm/yyyy"); "SPAReal"; Text(r.SPAReal; "[$-es]dd/mm/yyyy"); "Successes"; Text(r.Successes); "GPS"; r.GPS; "GermcountDate"; Text(r.GermcountDate; "[$-es]dd/mm/yyyy"); "NurseFate"; r.NurseFate; "ShipTo"; r.ShipTo; ""); "n/a")); ",") & "]"; ",") & "]}"));;
Set(varMsgCarga; "Creating Excel…");;
Set(varXlsRes; PIPE_ExportXlsx.Run(varXlsJson));;
Set(varMsgCarga; "");;
If(IsBlank(varXlsRes.url); Notify("The Excel could not be created"; NotificationType.Error); Download(varXlsRes.url);; Set(varPop; "");; Notify("Excel downloaded to your computer (Downloads folder)"; NotificationType.Success))
```

**Qué ve el usuario:**
- **Navegador (PC):** Summary → **⤓ Excel (.xlsx)** → elige *All filtered* u *Only selected* → **Download**. El archivo `Summary_2026_aaaammdd_hhmm_xxxxxx.xlsx` aparece en **Descargas**.
- **App móvil de Power Apps:** `Download()` abre el navegador del teléfono, que descarga el archivo.
