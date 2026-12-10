# Flujos de Power Automate, paso a paso (diseñador en español)

Haz los flujos en este orden: **1 → 2 → 3 → 4**. Todos se crean en **Power Automate → + Crear → Flujo de nube instantáneo**, salvo que el paso diga otra cosa.

## Antes de empezar: cómo se hacen las cosas en el diseñador

| Qué necesitas | Cómo se hace |
|---|---|
| **Cambiar el nombre de una acción** | Haz clic en el título de la acción y escribe el nombre exacto que indico (por ejemplo `BuscarLista`). Las expresiones usan ese nombre; los espacios se vuelven `_`. |
| **Escribir una expresión** | Haz clic dentro del campo → icono **fx** (*Insertar expresión*) → pega la expresión → **Agregar**. No la escribas como texto normal. |
| **Insertar contenido dinámico** | Haz clic dentro del campo → icono del **rayo** → elige el valor. |
| **Condición sin “modo avanzado”** | En **Condición**, primer cuadro: **fx** con la expresión que te doy. Operador: **es igual a**. Segundo cuadro: **fx** → `true` → Agregar. |
| **Encabezados (Headers)** | En *Enviar una solicitud HTTP a SharePoint* → **Parámetros avanzados** → **Encabezados**. Una fila por encabezado: clave a la izquierda, valor a la derecha. |
| **Paralelismo** | En *Aplicar a cada uno* → **Configuración** → **Control de simultaneidad: Activado** → **Grado de paralelismo**. |
| **Paginación** | En *Obtener elementos* → **Configuración** → **Paginación: Activado** → **Umbral** `100000`. |
| **Ejecutar después de un error** | En una acción → **Configuración** → **Ejecutar después** → marca **Ha fallado**. |

### Encabezados que se repiten

- **H1 (leer):** `Accept` = `application/json;odata=nometadata`
- **H2 (crear lista o columna):** `Accept` = `application/json;odata=verbose` · `Content-Type` = `application/json;odata=verbose`
- **H3 (crear o actualizar elementos):** `Accept` = `application/json;odata=nometadata` · `Content-Type` = `application/json;odata=nometadata`
- **H4 (actualizar un elemento):** H3 + `IF-MATCH` = `*` + `X-HTTP-Method` = `MERGE`

---

## FLUJO 1 · PIPE_CopiarLista (pasa DATASUMMARY1 a Proyecto-usuarios)

Copia las columnas, con los mismos nombres internos, y todos los datos. **No toca la lista vieja**, así procesos01 sigue funcionando mientras tanto.

1. **Desencadenador: Desencadenar un flujo manualmente** → **+ Agregar una entrada** → **Texto** dos veces:
   - Entrada 1: nombre `SitioOrigen`. Es la URL de tu sitio personal, por ejemplo `https://TU-TENANT-my.sharepoint.com/personal/tu_usuario_bti_com`. Es la parte de la URL de tu lista que va antes de `/Lists/`.
   - Entrada 2: nombre `Lista`. Escribe `DATASUMMARY1`.
2. **Inicializar variable**
   - Nombre `vDestino` · Tipo **Cadena** · Valor `https://TU-TENANT.sharepoint.com/sites/Proyecto-usuarios`
3. **Inicializar variable**
   - Nombre `vSelect` · Tipo **Cadena** · Valor: `Id,Title,`
4. **Enviar una solicitud HTTP a SharePoint** → nombre `CamposOrigen`
   - Dirección del sitio: *Escribir un valor personalizado* → rayo → **SitioOrigen**
   - Método **GET** · Encabezados **H1**
   - URI: escribe `_api/web/lists/getbytitle('`, inserta el rayo **Lista** y sigue con `')/fields?$select=InternalName,Title,TypeAsString,SchemaXml&$filter=Hidden eq false and ReadOnlyField eq false&$top=1000`
5. **Filtrar matriz** → nombre `Copiables`
   - Desde: **fx** `body('CamposOrigen')?['value']`
   - Condición: primer cuadro **fx**:
     ```
     and(not(contains(createArray('User','UserMulti','Lookup','LookupMulti','Calculated','Computed','Attachments','ContentTypeId','Guid','File','TaxonomyFieldType','TaxonomyFieldTypeMulti'), item()?['TypeAsString'])), not(startsWith(item()?['InternalName'], '_')), not(contains(createArray('Title','ContentType','Attachments','ComplianceAssetId','LinkTitle'), item()?['InternalName'])))
     ```
     Operador **es igual a**; segundo cuadro **fx** `true`.
6. **Enviar una solicitud HTTP a SharePoint** → nombre `BuscarDestino`
   - Sitio: **vDestino** · GET · H1
   - URI: `_api/web/lists?$select=Id&$filter=Title eq '` + rayo **Lista** + `'`
7. **Condición** → nombre `NoExisteDestino`
   - **fx** `length(body('BuscarDestino')?['value'])` **es igual a** **fx** `0`
   - **Verdadero:** agrega **Enviar una solicitud HTTP a SharePoint** → nombre `CrearDestino`
     - Sitio **vDestino** · POST · H2 · URI `_api/web/lists`
     - Cuerpo: escribe `{"__metadata":{"type":"SP.List"},"BaseTemplate":100,"Title":"`, inserta el rayo **Lista** y cierra con `"}`
   - **Falso:** no lleva nada.
8. **Enviar una solicitud HTTP a SharePoint** → nombre `CamposDestino`
   - Sitio **vDestino** · GET · H1
   - URI: `_api/web/lists/getbytitle('` + **Lista** + `')/fields?$select=InternalName&$top=1000`
9. **Aplicar a cada uno** → nombre `Para_cada_campo`
   - Entrada: **fx** `body('Copiables')`
   - **Sin paralelismo:** las columnas se crean en orden.
   - Dentro, **Condición** → nombre `FaltaCampo`
     - **fx** `contains(string(body('CamposDestino')?['value']), concat('"InternalName":"', items('Para_cada_campo')?['InternalName'], '"'))` **es igual a** **fx** `false`
     - **Verdadero:**
       - **Redactar** → nombre `BodyCampo`, Entradas **fx**:
         ```
         setProperty(json('{}'), 'parameters', setProperty(json('{"__metadata":{"type":"SP.XmlSchemaFieldCreationInformation"},"Options":8}'), 'SchemaXml', items('Para_cada_campo')?['SchemaXml']))
         ```
       - **Enviar una solicitud HTTP a SharePoint** → nombre `CrearCampo`
         - Sitio **vDestino** · POST · H2
         - URI: `_api/web/lists/getbytitle('` + **Lista** + `')/fields/createfieldasxml`
         - Cuerpo: rayo → **Salidas** de *BodyCampo*
   - Todavía dentro del bucle, **después** de la condición: **Anexar a variable de cadena** → `vSelect` → Valor **fx** `concat(items('Para_cada_campo')?['InternalName'], ',')`
10. **Condición** → nombre `FaltaIDOrigen`
    - **fx** `contains(string(body('CamposDestino')?['value']), '"InternalName":"IDOrigen"')` **es igual a** **fx** `false`
    - **Verdadero:** **Enviar una solicitud HTTP a SharePoint** · Sitio **vDestino** · POST · H2 · URI `_api/web/lists/getbytitle('` + **Lista** + `')/fields/createfieldasxml`
      - Cuerpo:
        ```json
        {"parameters":{"__metadata":{"type":"SP.XmlSchemaFieldCreationInformation"},"SchemaXml":"<Field Type='Number' Name='IDOrigen' StaticName='IDOrigen' DisplayName='IDOrigen' Indexed='TRUE'/>","Options":8}}
        ```
11. **Enviar una solicitud HTTP a SharePoint** → nombre `DestinoTieneDatos`
    - Sitio **vDestino** · GET · H1
    - URI: `_api/web/lists/getbytitle('` + **Lista** + `')/items?$select=Id&$top=1`
12. **Condición** → **fx** `length(body('DestinoTieneDatos')?['value'])` **es igual a** **fx** `0`
    - **Falso:** **Terminar** → Estado **Cancelado** → Mensaje “El destino ya tiene datos; no se copió para no duplicar”.
    - **Verdadero:** pon dentro los pasos 13 a 15.
13. **Inicializar variable** no se puede poner dentro de una condición. Por eso agrégala **arriba**, junto al paso 3:
    - Nombre `vNext` · Tipo **Cadena** · sin valor.
    - Dentro de **Verdadero**, usa **Establecer variable** `vNext` con **fx**:
      ```
      concat('_api/web/lists/getbytitle(''', triggerBody()?['text_1'], ''')/items?$select=', substring(variables('vSelect'), 0, sub(length(variables('vSelect')), 1)), '&$top=500')
      ```
      `text_1` es la entrada **Lista**. Si al poner el rayo ves otro nombre, usa ese.
14. **Hasta** (está en *Control*) → nombre `CopiarPaginas`
    - Condición: primer cuadro **fx** `variables('vNext')` · **es igual a** · segundo cuadro **fx** `''` (dos comillas simples).
    - **Cambiar límites:** Recuento `500`, Tiempo de espera `PT12H`.
    - Dentro:
      - **Enviar una solicitud HTTP a SharePoint** → nombre `LeerPagina`
        - Sitio **SitioOrigen** · GET · H1 · URI: rayo **vNext**
      - **Aplicar a cada uno** → nombre `Para_cada_item`
        - Entrada: **fx** `body('LeerPagina')?['value']`
        - **Paralelismo 10**
        - Dentro: **Enviar una solicitud HTTP a SharePoint** → nombre `CrearItem`
          - Sitio **vDestino** · POST · H3
          - URI: `_api/web/lists/getbytitle('` + **Lista** + `')/items`
          - Cuerpo: **fx** `setProperty(removeProperty(items('Para_cada_item'), 'Id'), 'IDOrigen', items('Para_cada_item')?['Id'])`
      - **Establecer variable** `vNext` con **fx**:
        ```
        if(empty(body('LeerPagina')?['odata.nextLink']), '', concat('_api/', last(split(body('LeerPagina')?['odata.nextLink'], '/_api/'))))
        ```
15. **Guardar** → **Probar** → **Manualmente**. Al terminar, compara en *Configuración de la lista* el número de elementos de las dos listas.

> **Si un elemento falla:** abre la ejecución → *Para_cada_item* → busca el que está en rojo y revisa el mensaje. Lo más común es una columna de persona o de búsqueda: esas no se copian.

---

## FLUJO 2 · PIPE_CrearListas (listas y columnas nuevas, y datos iniciales)

Puedes correrlo varias veces: lo que ya existe no se toca.

1. **Desencadenar un flujo manualmente**, sin entradas.
2. **Inicializar variable** `vSitio` (Cadena) = URL de Proyecto-usuarios.
3. **Inicializar variable** `vLog` (Cadena), vacía.
4. **Redactar** → nombre `Definiciones`. En Entradas pega **todo** el contenido de `Definiciones_Listas.json`.
5. **Redactar** → nombre `Datos`. En Entradas pega **todo** `Datos_Iniciales.json`.
6. **Aplicar a cada uno** → nombre `Para_cada_lista`
   - Entrada **fx** `outputs('Definiciones')`
   - **Sin paralelismo.**
   - Dentro:
     1. **Enviar una solicitud HTTP a SharePoint** → `BuscarLista`
        - Sitio **vSitio** · GET · H1
        - URI: `_api/web/lists?$select=Id&$filter=Title eq '` + **fx** `items('Para_cada_lista')?['lista']` + `'`
     2. **Condición** → `ProcesarLista`
        - **fx** `or(greater(length(body('BuscarLista')?['value']), 0), equals(items('Para_cada_lista')?['soloSiExiste'], false))` **es igual a** **fx** `true`
     3. En **Verdadero**:
        - **Condición** → `NoExisteLista`: **fx** `length(body('BuscarLista')?['value'])` **es igual a** **fx** `0`
          - **Verdadero:** **Enviar una solicitud HTTP a SharePoint** → `CrearLista`
            - Sitio **vSitio** · POST · H2 · URI `_api/web/lists`
            - Cuerpo **fx**: `setProperty(setProperty(json('{"__metadata":{"type":"SP.List"},"BaseTemplate":100}'), 'Title', items('Para_cada_lista')?['lista']), 'Description', items('Para_cada_lista')?['descripcion'])`
        - **Enviar una solicitud HTTP a SharePoint** → `LeerCampos`
          - Sitio **vSitio** · GET · H1
          - URI: `_api/web/lists/getbytitle('` + **fx** `items('Para_cada_lista')?['lista']` + `')/fields?$select=InternalName,Title&$top=1000`
        - **Filtrar matriz** → `Faltantes`
          - Desde **fx** `items('Para_cada_lista')?['campos']`
          - Condición: **fx** `and(not(contains(string(body('LeerCampos')?['value']), concat('"InternalName":"', item()?['nombre'], '"'))), not(contains(string(body('LeerCampos')?['value']), concat('"Title":"', item()?['titulo'], '"'))))` **es igual a** **fx** `true`
        - **Aplicar a cada uno** → `Para_cada_faltante`, Entrada **fx** `body('Faltantes')`, sin paralelismo:
          - **Enviar una solicitud HTTP a SharePoint** → `CrearCampo`
            - Sitio **vSitio** · POST · H2
            - URI: `_api/web/lists/getbytitle('` + **fx** `items('Para_cada_lista')?['lista']` + `')/fields/createfieldasxml`
            - Cuerpo **fx**: `setProperty(json('{}'), 'parameters', setProperty(json('{"__metadata":{"type":"SP.XmlSchemaFieldCreationInformation"},"Options":24}'), 'SchemaXml', items('Para_cada_faltante')?['xml']))`
        - **Anexar a variable de cadena** `vLog` → **fx** `concat(items('Para_cada_lista')?['lista'], ': ', length(body('Faltantes')), ' columnas nuevas | ')`
     4. En **Falso:** **Anexar a variable de cadena** `vLog` → **fx** `concat(items('Para_cada_lista')?['lista'], ': no existe en el sitio (omitida) | ')`
7. **Aplicar a cada uno** → `Para_cada_dato`, Entrada **fx** `outputs('Datos')`, sin paralelismo:
   - **Enviar una solicitud HTTP a SharePoint** → `HayFilas`
     - Sitio **vSitio** · GET · H1
     - URI: `_api/web/lists/getbytitle('` + **fx** `items('Para_cada_dato')?['lista']` + `')/items?$select=Id&$top=1`
   - **Condición**: **fx** `length(body('HayFilas')?['value'])` **es igual a** **fx** `0`
     - **Verdadero:** **Aplicar a cada uno** → `Para_cada_fila`, Entrada **fx** `items('Para_cada_dato')?['filas']`, **paralelismo 10**:
       - **Enviar una solicitud HTTP a SharePoint** → `CrearFila`
         - Sitio **vSitio** · POST · H3
         - URI: `_api/web/lists/getbytitle('` + **fx** `items('Para_cada_dato')?['lista']` + `')/items`
         - Cuerpo **fx** `items('Para_cada_fila')`
8. **Redactar** → `Resultado` → rayo **vLog**.
9. **Guardar** → **Probar**.

**Después de correrlo:**
- Revisa que estas columnas estén indexadas (*Configuración de la lista → Columnas indizadas*):
  - CFG_CATALOGOS: Tipo, Cultivo
  - CFG_ETAPAS: Cultivo
  - DATASUMMARY1: Key, IDOrigen
  - SOLICITUDESPA1: NoSolicitud, SetID
  - LOG_CARGA: Destino, FechaCarga
- En **PLN_Config** agrega los elementos que falten (Title → Valor): `VentTras` → 14, `Criterio` → 0. Ya deberían existir `Gracia`, `Agrupar`, `Sobre`, `Ventana` y `Prox`.
- En **PLN_Parametros**, llena **Familia** (`Solanaceas` o `Cucurbits`), **ColorHex** (por ejemplo `#d35442`) y **Orden** en cada cultivo.
- En **PLN_INVERNADEROS**, llena **Bloque**, **Tipo** y **Sitio** (`Salama Station`). Si dejas Sitio vacío, el invernadero aparece en todos los sitios.

---

## FLUJO 3 · PIPE_ImportExcel (Excel → DATASUMMARY1 o PLN_VCR)

**A. Office Script**
1. Abre cualquier Excel en **Excel para la web** → **Automatizar** → **Nuevo script**.
2. Borra todo y pega `LimpiarExcel.ts`.
3. Guárdalo como **LimpiarExcel**, con la misma cuenta con la que vas a crear el flujo.

**B. Biblioteca.** En Proyecto-usuarios crea la biblioteca de documentos **Cargas Pipeline** y dentro la carpeta **Exportaciones** (la usa el flujo 4).

**C. Flujo.** Créalo como **Flujo de nube automatizado** → desencadenador **SharePoint · Para un archivo seleccionado** → Sitio Proyecto-usuarios → Biblioteca **Cargas Pipeline**.
1. En el desencadenador → **+ Agregar una entrada**:
   - **Texto** `Destino` → Agregar una lista desplegable de opciones: `Summary`, `VCR`
   - **Número** `Anio`
   - **Texto** `Sitio`
2. **Obtener propiedades de archivo** (SharePoint) → Sitio, Biblioteca **Cargas Pipeline**, Id: rayo **ID** del desencadenador.
3. **Inicializar variable** (6 veces):

   | Nombre | Tipo | Valor |
   |---|---|---|
   | `vSitio` | Cadena | URL del sitio |
   | `vLista` | Cadena | **fx** `if(equals(triggerBody()?['text'], 'VCR'), 'PLN_VCR', 'DATASUMMARY1')` |
   | `vClaveExcel` | Cadena | **fx** `if(equals(triggerBody()?['text'], 'VCR'), 'VCR ID', 'Set Name')` |
   | `vClaveSP` | Cadena | **fx** `if(equals(triggerBody()?['text'], 'VCR'), 'VCRID', 'Key')` |
   | `vExtras` | Cadena | **fx** `if(equals(triggerBody()?['text'], 'VCR'), concat('{"Anio":', string(triggerBody()?['number']), ',"SiteName":"', triggerBody()?['text_1'], '","Estado":"Pendiente"}'), '{}')` |
   | `vRun` | Cadena | **fx** `concat(triggerBody()?['text'], '-', formatDateTime(utcNow(), 'yyyyMMdd-HHmm'))` |

   Agrega también `vFallidos` → Tipo **Matriz** → Valor `[]`.

   > Si al insertar las entradas con el rayo ves nombres distintos de `text`, `number` y `text_1`, usa los que te muestre.
4. **Enviar una solicitud HTTP a SharePoint** → `Campos`
   - GET · H1
   - URI: `_api/web/lists/getbytitle('` + rayo **vLista** + `')/fields?$select=InternalName,Title,TypeAsString&$filter=Hidden eq false and ReadOnlyField eq false&$top=1000`
5. **Obtener elementos** (SharePoint) → `Existentes`
   - Nombre de la lista: *Escribir un valor personalizado* → rayo **vLista**
   - **Parámetros avanzados → Consulta de filtro:** vacío para Summary. Para VCR escribe `Anio eq ` + rayo **Anio** + ` and SiteName eq '` + rayo **Sitio** + `'`.
   - **Configuración → Paginación activada, Umbral 100000.**
6. **Seleccionar** → `Claves`
   - Desde **fx** `body('Existentes')?['value']`
   - Asignar, una fila por clave:
     - `Id` → **fx** `item()?['ID']`
     - `Clave` → **fx** `item()?[variables('vClaveSP')]`
     - `SyncHash` → **fx** `item()?['SyncHash']`
     - `EnExcel` → **fx** `item()?['EnExcel']`
7. **Ejecutar script** (Excel Online (Empresa)) → `Run_script`
   - Ubicación: Proyecto-usuarios · Biblioteca **Cargas Pipeline** · Archivo: rayo **Identificador** de *Obtener propiedades de archivo* · Script: **LimpiarExcel**
   - Parámetros:
     - `claveExcel`: **vClaveExcel**
     - `claveSP`: **vClaveSP**
     - `camposJson`: **fx** `string(body('Campos')?['value'])`
     - `existentesJson`: **fx** `string(body('Claves'))`
     - `vaciosBorran`: **Sí** para Summary. Si quieres un solo flujo, usa **fx** `equals(triggerBody()?['text'], 'Summary')`.
     - `protegidas`: `Status;Remarks;CamposExtra;StatusManual;Estado`
     - `extrasCrearJson`: **vExtras**
     - `hoja`: vacío
     - `formatoFecha`: `DMY`
8. **Aplicar a cada uno** → `Crear`, Entrada **fx** `json(outputs('Run_script')?['body/result/crearJson'])`, **paralelismo 10**:
   - **Enviar una solicitud HTTP a SharePoint** → `CrearItem`
     - POST · H3
     - URI: `_api/web/lists/getbytitle('` + **vLista** + `')/items`
     - Cuerpo **fx** `items('Crear')`
   - **Anexar a variable de matriz** `vFallidos` → **fx** `items('Crear')`. En esta acción: **Configuración → Ejecutar después → solo “Ha fallado”**.
9. **Aplicar a cada uno** → `Actualizar`, Entrada **fx** `json(outputs('Run_script')?['body/result/actualizarJson'])`, **paralelismo 10**:
   - **Enviar una solicitud HTTP a SharePoint**
     - POST · H4
     - URI: `_api/web/lists/getbytitle('` + **vLista** + `')/items(` + **fx** `items('Actualizar')?['Id']` + `)`
     - Cuerpo **fx** `items('Actualizar')?['campos']`
   - Mismo **Anexar a variable de matriz** de fallos, solo con “Ha fallado”.
10. **Aplicar a cada uno** → `NoEnExcel`, Entrada **fx** `json(outputs('Run_script')?['body/result/noEnExcelJson'])`:
    - HTTP POST · H4
    - URI: `.../items(` + **fx** `items('NoEnExcel')` + `)`
    - Cuerpo: `{"EnExcel": false}`
11. **Aplicar a cada uno** → `Log`, Entrada **fx** `json(outputs('Run_script')?['body/result/logJson'])`, **paralelismo 20**:
    - HTTP POST · H3
    - URI: `_api/web/lists/getbytitle('LOG_CARGA')/items`
    - Cuerpo **fx**:
      ```
      setProperty(setProperty(setProperty(setProperty(setProperty(setProperty(setProperty(setProperty(json('{}'), 'Title', variables('vRun')), 'Destino', variables('vLista')), 'Fila', items('Log')?['Fila']), 'Columna', items('Log')?['Columna']), 'ValorExcel', string(items('Log')?['ValorExcel'])), 'Accion', items('Log')?['Accion']), 'Nivel', items('Log')?['Nivel']), 'FechaCarga', utcNow())
      ```
12. **Enviar correo electrónico (V2)** a ti:
    - Asunto: `Carga ` + **vLista** + `: ` + **fx** `outputs('Run_script')?['body/result/nuevas']` + ` nuevas, ` + **fx** `outputs('Run_script')?['body/result/actualizadas']` + ` actualizadas`
    - Cuerpo: filas leídas, sin cambio, advertencias, errores, `columnasSinMatch` y **fx** `length(variables('vFallidos'))`.

**Para usarlo:** sube el Excel a *Cargas Pipeline* → selecciónalo → menú **Automatizar** → **PIPE_ImportExcel** → elige Destino → **Ejecutar flujo**. Cuando funcione, **desactiva tu flujo viejo de Excel**.

---

## FLUJO 4 · PIPE_ExportXlsx (botón ⤓ Excel del Summary)

1. **Office Script:** crea **EscribirExcel** con el contenido de `EscribirExcel.ts`, igual que en el flujo 3.
2. **Plantilla:** sube a **Cargas Pipeline/Exportaciones** un Excel vacío con el nombre `Plantilla.xlsx`.
3. **Flujo de nube instantáneo** → desencadenador **Cuando Power Apps llama a un flujo (V2)** → **+ Agregar una entrada** → **Texto** `Datos`.
4. **Obtener contenido de archivo mediante ruta de acceso** (SharePoint) → Sitio Proyecto-usuarios → Ruta `/Cargas Pipeline/Exportaciones/Plantilla.xlsx`.
5. **Crear archivo** (SharePoint) → `Crear_archivo`
   - Ruta de la carpeta `/Cargas Pipeline/Exportaciones`
   - Nombre de archivo **fx** `concat(json(triggerBody()?['text'])?['nombre'], '.xlsx')`
   - Contenido: rayo **Contenido del archivo** del paso 4
6. **Ejecutar script** → Archivo: rayo **Id** de *Crear archivo* → Script **EscribirExcel** → `datosJson`: rayo **Datos**.
7. **Responder a una aplicación o flujo de Power Apps** → **+ Agregar una salida** → **Texto** → nombre `url` → valor **fx**:
   ```
   concat('https://TU-TENANT.sharepoint.com/sites/Proyecto-usuarios', replace(body('Crear_archivo')?['Path'], ' ', '%20'))
   ```
8. **Guardar.** En Power Apps: **Acción → Power Automate → Agregar flujo → PIPE_ExportXlsx**. Debe quedar con ese nombre exacto.

> **Si cambias el flujo después de agregarlo a la app** (entradas o salidas): en Power Apps quítalo y agrégalo otra vez (error E16).
