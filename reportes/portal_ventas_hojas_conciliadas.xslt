<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns="http://www.w3.org/1999/xhtml">
    <xsl:template match="ventas-historica">
        <xsl:variable name="formato" select="../formatos/formato[@id=current()/@informe]"/>
        <xsl:variable name="mes" select="../periodos/mes[@id=substring(current()/@desde,1,7) and @id=substring(current()/@hasta,1,7)]"/>
        <section class="historica" aria-labelledby="ventas-historica-titulo">
            <style><![CDATA[
                .historica {
                    --historica-venta-previa: #92d050;
                    --historica-efectivo-corte: #fff386;
                    --historica-rasurado: #b4c6e7;
                    --historica-deposito: #fff49a;
                }
                .historica-colores {
                    display: flex; flex-wrap: wrap; gap: .25rem 1rem;
                    margin: 0 0 .5rem; padding: 0; list-style: none; color: #4b5563; font-size: .75rem;
                }
                .historica-colores li { display: inline-flex; gap: .35rem; align-items: center; }
                .historica-colores span {
                    inline-size: .72rem; block-size: .72rem; flex: 0 0 auto; border: 1px solid #7b8086; border-radius: 2px;
                }
                .historica-colores .venta-previa { background: var(--historica-venta-previa); }
                .historica-colores .efectivo-corte { background: var(--historica-efectivo-corte); }
                .historica-colores .rasurado { background: var(--historica-rasurado); }
                .historica-colores .deposito { background: var(--historica-deposito); inline-size: 1.4rem; }
                .historica-sheet {
                    border: 1px solid #87929c; background: #fff; overflow: auto;
                    max-block-size: 66vh; max-block-size: 66dvh; scroll-padding-block-start: 1.5rem;
                }
                .historica-table { margin: 0; width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font: .78rem/1.25 Calibri, Arial, sans-serif; color: #111; }
                .historica-table th, .historica-table td { vertical-align: middle; white-space: nowrap; padding: .06rem .34rem; border: solid #404040; border-width: 0 1px 1px 0; }
                .historica-table tr > :last-child { border-right: 0; }
                .historica-table thead th {
                    position: sticky; top: 0; z-index: 2; background: #9bc2e6; font-weight: 700;
                }
                .historica-table thead th:first-child { left: 0; z-index: 3; }
                .historica-conciliacion thead th { background: #ffd966; }
                .historica-table tbody th { background: #fff; }
                .historica-table tbody th[scope="row"], .historica-table tfoot th {
                    position: sticky; left: 0; z-index: 1;
                }
                .historica-table tfoot th, .historica-table tfoot td { background: #e5e8eb; border-top: 2px solid #566573; border-bottom: 0; font-weight: 700; }
                .historica-table .venta-previa { background: var(--historica-venta-previa); }
                .historica-table .efectivo-corte { background: var(--historica-efectivo-corte); }
                .historica-table .rasurado { background: var(--historica-rasurado); }
                .historica-table .historica-con-deposito > * { background: var(--historica-deposito); }
                .historica-table .historica-dia {
                    display: inline-grid; place-items: center;
                    inline-size: 1.35rem; block-size: 1.35rem; padding: 0;
                    border: 1px solid #8299af; border-radius: .25rem; color: #173b5c;
                    background: #f7faff; font: inherit; font-weight: 650; vertical-align: middle; cursor: pointer;
                }
                .historica-table .historica-dia:hover { background: #e9f2fc; }
                .historica-table .historica-dia:focus-visible { outline: 2px solid #17599a; outline-offset: 1px; }
                .historica-table .historica-dia[aria-expanded="true"] { background: #dbeafa; border-color: #527da3; }
                .historica-dia-celda {
                    display: grid; grid-template-columns: 2ch 1.35rem 1.35rem;
                    justify-content: end; align-items: center; gap: .3rem;
                    font-variant-numeric: tabular-nums;
                }
                .historica-cotejo {
                    display: inline-grid; place-items: center; box-sizing: border-box;
                    inline-size: 1.35rem; block-size: 1.35rem;
                    border: 1px solid transparent; border-radius: .25rem;
                    background: #f2f4f6; color: #444f5b;
                }
                .historica-cotejo svg { inline-size: .9rem; block-size: .9rem; }
                .historica-cotejo-coincide { background: #e2f3e8; color: #185735; border-color: #9dcdaf; }
                .historica-cotejo-difiere { background: #ffe6a3; color: #5a3900; border-color: #bd8a29; }
                .historica-table tbody td.historica-importe-coincide { background: #e2f3e8; color: #185735; }
                .historica-table tbody td.historica-importe-difiere { background: #ffe6a3; color: #5a3900; font-weight: 700; }
                .historica-dia-icon { inline-size: .65rem; text-align: center; }
                .historica-dia-icon::before { content: "+"; }
                .historica-dia[aria-expanded="true"] .historica-dia-icon::before { content: "−"; }
                .historica-table .historica-detalle > td { background: #f1f6fa; padding: .8rem; white-space: normal; }
                .historica-detalle-panel { position: sticky; left: .8rem; width: min(85vw, 53rem); max-width: 100%; }
                .historica-detalle-panel td, .historica-detalle-panel th { border: 0; border-bottom: 1px solid #d4dee7; }
            ]]></style>
            <h3 class="h5 mb-1">LA CONVIVENCIA GASTRONÓMICA</h3>
            <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
                <h4 id="ventas-historica-titulo" class="h6 m-0"><xsl:choose>
                    <xsl:when test="@informe='conciliacion'">RASURADO</xsl:when>
                    <xsl:otherwise>VENTAS DIARIAS</xsl:otherwise>
                </xsl:choose></h4>
                <span class="small text-muted"><xsl:choose>
                    <xsl:when test="$mes and @desde=$mes/@desde and @hasta=$mes/@hasta"><xsl:value-of select="$mes/@titulo"/></xsl:when>
                    <xsl:otherwise><xsl:value-of select="@desde"/> al <xsl:value-of select="@hasta"/></xsl:otherwise>
                </xsl:choose></span>
            </div>
            <xsl:if test="not(corte)"><p class="small text-muted" role="status">Sin respaldos oficiales cargados para el periodo seleccionado.</p></xsl:if>
            <xsl:if test="$formato and (dia or $mes)">
                <ul id="ventas-historica-colores" class="historica-colores" aria-label="Colores de la tabla">
                    <xsl:if test="@informe='conciliacion'">
                        <li><span class="venta-previa" aria-hidden="true"/>Venta previa</li>
                        <li><span class="efectivo-corte" aria-hidden="true"/>Efectivo después del rasurado</li>
                        <li><span class="rasurado" aria-hidden="true"/>Importe rasurado</li>
                    </xsl:if>
                    <li><span class="deposito" aria-hidden="true"/>Fila amarilla: fecha de depósito registrada</li>
                </ul>
                <div class="table-responsive historica-sheet" tabindex="0" role="region" aria-labelledby="ventas-historica-titulo">
                    <table class="historica-table historica-{@informe}" aria-labelledby="ventas-historica-titulo" aria-describedby="ventas-historica-colores">
                        <thead><tr><th scope="col">DÍA</th>
                            <xsl:for-each select="$formato/columna">
                                <th scope="col" class="text-end">
                                    <xsl:if test="@campo='facturacion'"><xsl:attribute name="title">Estimación del reporte: venta previa menos diferencia de efectivo</xsl:attribute></xsl:if>
                                    <xsl:value-of select="@titulo"/>
                                </th>
                            </xsl:for-each>
                        </tr></thead>
                        <tbody>
                            <xsl:choose>
                                <xsl:when test="$mes">
                                    <xsl:call-template name="historica-dias-mes">
                                        <xsl:with-param name="reporte" select="."/>
                                        <xsl:with-param name="columnas" select="$formato/columna"/>
                                        <xsl:with-param name="mes" select="$mes/@id"/>
                                        <xsl:with-param name="ultimo" select="number(substring($mes/@hasta,9,2))"/>
                                    </xsl:call-template>
                                </xsl:when>
                                <xsl:otherwise>
                                    <xsl:for-each select="dia">
                                        <xsl:call-template name="historica-fila">
                                            <xsl:with-param name="datos" select="."/>
                                            <xsl:with-param name="columnas" select="$formato/columna"/>
                                            <xsl:with-param name="fecha" select="@fecha"/>
                                            <xsl:with-param name="etiqueta" select="@fecha"/>
                                            <xsl:with-param name="detalle" select="detalle-dia[@abierto]"/>
                                        </xsl:call-template>
                                    </xsl:for-each>
                                </xsl:otherwise>
                            </xsl:choose>
                        </tbody>
                        <tfoot><tr><th scope="row">TOTAL</th>
                            <xsl:call-template name="historica-celdas">
                                <xsl:with-param name="datos" select="totales"/>
                                <xsl:with-param name="columnas" select="$formato/columna"/>
                                <xsl:with-param name="facturable" select="boolean(dia[@total]) and not(dia[@total and not(@ventaPrevia and @diferencia)])"/>
                            </xsl:call-template>
                        </tr></tfoot>
                    </table>
                </div>
                <p class="small text-muted mt-2 mb-2">El guion indica que falta un dato. Importe e IVA provienen del corte de Soft Restaurant. Cotejo de importes al centavo con las referencias guardadas. En los importes cotejados se indica el valor de referencia y la diferencia.
                    <xsl:if test="@informe='conciliacion'"> <xsl:if test="@rasuradoVersion"> En Rasurado, * indica un importe tomado del Excel total o parcialmente. Solo los días con cambios identificados abren el detalle.</xsl:if> Facturación SAT es el cálculo del Excel por día y su suma en el periodo.</xsl:if>
                </p>
            </xsl:if>
            <xsl:if test="@sucursalCotejo or count(corte)=1">
                <dialog class="historica-confirmar-cotejo rounded border p-4" aria-labelledby="historica-confirmar-titulo">
                    <h2 id="historica-confirmar-titulo" class="h5">Confirmar que los datos están correctos</h2>
                    <p data-cotejo-dia="" class="small text-muted"></p>
                    <form data-puede-cotejar="{@puedeCotejar}">
                        <dl class="mb-3"></dl>
                        <p role="alert" class="small text-danger"></p>
                        <div class="d-flex gap-2 justify-content-end">
                            <button type="button" class="btn btn-outline-secondary" onclick="this.closest('dialog').close()">Cerrar</button>
                            <xsl:if test="@puedeCotejar='1'">
                                <button type="submit" class="btn btn-primary" name="modo" value="todos">Confirmar todos</button>
                            </xsl:if>
                        </div>
                    </form>
                </dialog>
            </xsl:if>
            <xsl:if test="corte">
                <details class="mb-2">
                    <summary>Respaldos utilizados</summary>
                    <ul class="mb-1"><xsl:for-each select="corte"><li>
                        <xsl:value-of select="@sucursal"/> · <xsl:value-of select="@mes"/> · Corte <xsl:value-of select="@oficial"/>
                        <xsl:if test="@previo"> · Previo <xsl:value-of select="@previo"/></xsl:if>
                        <xsl:if test="@comparado='0'"> · Sin respaldo previo comparable</xsl:if>
                    </li></xsl:for-each></ul>
                </details>
            </xsl:if>
            <xsl:if test="egresos/egreso">
                <details>
                    <summary>Egresos en efectivo capturados en Excel</summary>
                    <div class="table-responsive">
                        <table class="table table-sm">
                            <thead><tr><th>Mes</th><th>Concepto</th><th class="text-end">Importe</th></tr></thead>
                            <tbody><xsl:for-each select="egresos/egreso"><tr>
                                <td><xsl:value-of select="@mes"/></td><td><xsl:value-of select="@concepto"/></td>
                                <xsl:call-template name="historica-importe"><xsl:with-param name="valor" select="@importe"/></xsl:call-template>
                            </tr></xsl:for-each></tbody>
                        </table>
                    </div>
                </details>
            </xsl:if>
        </section>
    </xsl:template>

    <xsl:template name="historica-dias-mes">
        <xsl:param name="reporte"/>
        <xsl:param name="columnas"/>
        <xsl:param name="mes"/>
        <xsl:param name="ultimo"/>
        <xsl:param name="dia" select="1"/>
        <xsl:variable name="fecha" select="concat($mes,'-',format-number($dia,'00'))"/>
        <xsl:call-template name="historica-fila">
            <xsl:with-param name="datos" select="$reporte/dia[@fecha=$fecha]"/>
            <xsl:with-param name="columnas" select="$columnas"/>
            <xsl:with-param name="fecha" select="$fecha"/>
            <xsl:with-param name="etiqueta" select="$dia"/>
            <xsl:with-param name="detalle" select="$reporte/dia[@fecha=$fecha]/detalle-dia[@abierto]"/>
        </xsl:call-template>
        <xsl:if test="$dia &lt; $ultimo">
            <xsl:call-template name="historica-dias-mes">
                <xsl:with-param name="reporte" select="$reporte"/>
                <xsl:with-param name="columnas" select="$columnas"/>
                <xsl:with-param name="mes" select="$mes"/>
                <xsl:with-param name="ultimo" select="$ultimo"/>
                <xsl:with-param name="dia" select="$dia + 1"/>
            </xsl:call-template>
        </xsl:if>
    </xsl:template>

    <xsl:template name="historica-fila">
        <xsl:param name="datos"/>
        <xsl:param name="columnas"/>
        <xsl:param name="fecha"/>
        <xsl:param name="etiqueta"/>
        <xsl:param name="detalle"/>
        <xsl:variable name="pagina" select="$detalle/pagina[@indice=$detalle/@pagina]"/>
        <tr>
            <xsl:if test="normalize-space($datos/@depositoFecha) != ''"><xsl:attribute name="class">historica-con-deposito</xsl:attribute></xsl:if>
            <th scope="row" class="text-end">
                <div class="historica-dia-celda">
                    <span><xsl:value-of select="$etiqueta"/></span>
                    <span><xsl:if test="$datos[@tieneDetalle='1' or not(@tieneDetalle)]">
                        <button type="button" class="historica-dia" data-portal-day="{$fecha}"
                            aria-label="Cambios de tickets del {$fecha}" title="Mostrar u ocultar cambios de tickets"
                            aria-expanded="{boolean($detalle)}" onclick="this.dispatch('portal:dia')">
                            <xsl:if test="$detalle">
                                <xsl:attribute name="aria-controls">historica-detalle-<xsl:value-of select="$fecha"/></xsl:attribute>
                            </xsl:if>
                            <span class="historica-dia-icon" aria-hidden="true"></span>
                        </button>
                    </xsl:if></span>
                    <xsl:call-template name="historica-cotejo-dia">
                        <xsl:with-param name="datos" select="$datos"/>
                    </xsl:call-template>
                </div>
            </th>
            <xsl:call-template name="historica-celdas">
                <xsl:with-param name="datos" select="$datos"/>
                <xsl:with-param name="columnas" select="$columnas"/>
            </xsl:call-template>
        </tr>
        <xsl:if test="$detalle">
            <tr class="historica-detalle" id="historica-detalle-{$fecha}"><td colspan="{count($columnas) + 1}">
                <section class="historica-detalle-panel" aria-label="Cambios de tickets del {$fecha}">
                    <h5 class="h6 mb-2">Cambios de tickets del <xsl:value-of select="$fecha"/></h5>
                    <xsl:choose>
                        <xsl:when test="$pagina/@consultando"><xsl:call-template name="portal-continuation-loading"><xsl:with-param name="label" select="'Consultando cambios…'"/><xsl:with-param name="date" select="$fecha"/></xsl:call-template></xsl:when>
                        <xsl:when test="$pagina/@error">
                            <p class="mb-2" role="alert"><xsl:value-of select="$pagina/@error"/></p>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-portal-day="{$fecha}"
                                data-portal-page="{$detalle/@pagina}" onclick="this.dispatch('portal:dia')">Reintentar</button>
                        </xsl:when>
                        <xsl:otherwise>
                            <xsl:apply-templates select="$pagina/detalle">
                                <xsl:with-param name="fecha" select="$fecha"/>
                            </xsl:apply-templates>
                        </xsl:otherwise>
                    </xsl:choose>
                </section>
            </td></tr>
        </xsl:if>
    </xsl:template>

    <xsl:template name="historica-cotejo-dia">
        <xsl:param name="datos"/>
        <xsl:variable name="referencias" select="$datos/@efectivoReferencia | $datos/@efectivoExcel[not(../@efectivoReferencia)] | $datos/@tarjetaReferencia | $datos/@tarjetaExcel[not(../@tarjetaReferencia)] | $datos/@propinaReferencia | $datos/@propinaExcel[not(../@propinaReferencia)]"/>
        <xsl:variable name="pendientes" select="$datos/@efectivo[not(../@efectivoReferencia or ../@efectivoExcel)] | $datos/@tarjeta[not(../@tarjetaReferencia or ../@tarjetaExcel)] | $datos/@propina[not(../@propinaReferencia or ../@propinaExcel)] | $datos/@rasurado[not(../@rasuradoReferencia or ../@rasuradoExcel) and ../@rasuradoFuente='respaldos']"/>
        <xsl:variable name="abrirCotejo" select="($datos/../@sucursalCotejo or count($datos/../corte)=1) and $pendientes"/>
        <xsl:if test="$abrirCotejo">
            <button type="button" class="historica-cotejo historica-cotejo-parcial" data-cotejo-fecha="{$datos/@fecha}"
                onclick="this.dispatch('portal:cotejarDia')" title="Ver importes pendientes de cotejo"
                aria-label="Ver importes pendientes de cotejo del {$datos/@fecha}">?</button>
        </xsl:if>
        <xsl:variable name="estados">
            <xsl:for-each select="$referencias">
                <xsl:variable name="campo" select="substring-before(concat(substring-before(concat(local-name(), 'Referencia'), 'Referencia'), 'Excel'), 'Excel')"/>
                <xsl:variable name="actual" select="number(../@*[local-name()=$campo])"/>
                <xsl:if test="number(.)=number(.) and $actual=$actual"><xsl:choose>
                    <xsl:when test="round(number(.) * 100) = round($actual * 100)">=</xsl:when>
                    <xsl:otherwise>!</xsl:otherwise>
                </xsl:choose></xsl:if>
            </xsl:for-each>
        </xsl:variable>
        <xsl:choose>
            <xsl:when test="contains($estados, '!')">
                <xsl:call-template name="historica-cotejo-icono"><xsl:with-param name="estado" select="'difiere'"/><xsl:with-param name="ayuda" select="'Hay importes distintos de la referencia'"/></xsl:call-template>
            </xsl:when>
            <xsl:when test="string-length($estados)=3 and not($abrirCotejo)">
                <xsl:call-template name="historica-cotejo-icono"><xsl:with-param name="estado" select="'coincide'"/><xsl:with-param name="ayuda" select="'Efectivo después del rasurado, tarjeta y propina coinciden con sus referencias'"/></xsl:call-template>
            </xsl:when>
            <xsl:when test="$estados != '' and not($abrirCotejo)">
                <xsl:call-template name="historica-cotejo-icono"><xsl:with-param name="estado" select="'parcial'"/><xsl:with-param name="ayuda" select="'Los importes que tienen referencia coinciden con sus referencias'"/></xsl:call-template>
            </xsl:when>
            <xsl:when test="not($abrirCotejo)">
                <xsl:call-template name="historica-cotejo-rasurado"><xsl:with-param name="datos" select="$datos"/></xsl:call-template>
            </xsl:when>
        </xsl:choose>
    </xsl:template>

    <xsl:template name="historica-cotejo-rasurado">
        <xsl:param name="datos"/>
        <xsl:variable name="excel" select="number($datos/@rasuradoReferencia | $datos/@rasuradoExcel[not(../@rasuradoReferencia)])"/>
        <xsl:variable name="respaldos" select="number($datos/@rasurado)"/>
        <xsl:variable name="comparable" select="$datos/@rasuradoFuente='respaldos' and $excel=$excel and $respaldos=$respaldos"/>
        <xsl:variable name="coincide" select="round($excel * 100) = round($respaldos * 100)"/>
        <xsl:if test="$excel=$excel or $respaldos=$respaldos">
            <xsl:variable name="ayuda">
                    <xsl:choose>
                        <xsl:when test="$comparable">
                            <xsl:text>Rasurado de referencia </xsl:text><xsl:value-of select="format-number($excel, '$#,##0.00;-$#,##0.00')"/>
                            <xsl:text> · Respaldos </xsl:text><xsl:value-of select="format-number($respaldos, '$#,##0.00;-$#,##0.00')"/>
                            <xsl:text> · Diferencia (respaldos menos referencia) </xsl:text><xsl:value-of select="format-number($respaldos - $excel, '$#,##0.00;-$#,##0.00')"/>
                        </xsl:when>
                        <xsl:when test="not($excel=$excel)">Falta el importe de referencia para rasurado.</xsl:when>
                        <xsl:otherwise>Falta un importe de rasurado obtenido solo de respaldos.</xsl:otherwise>
                    </xsl:choose>
            </xsl:variable>
            <xsl:variable name="estado"><xsl:choose>
                <xsl:when test="not($comparable)">parcial</xsl:when>
                <xsl:when test="$coincide">coincide</xsl:when>
                <xsl:otherwise>difiere</xsl:otherwise>
            </xsl:choose></xsl:variable>
            <xsl:call-template name="historica-cotejo-icono">
                <xsl:with-param name="estado" select="$estado"/>
                <xsl:with-param name="ayuda" select="$ayuda"/>
            </xsl:call-template>
        </xsl:if>
    </xsl:template>

    <xsl:template name="historica-cotejo-icono">
        <xsl:param name="estado"/>
        <xsl:param name="ayuda"/>
        <xsl:variable name="etiqueta"><xsl:choose>
            <xsl:when test="$estado='coincide'">Coincide</xsl:when>
            <xsl:when test="$estado='difiere'">Hay diferencias</xsl:when>
            <xsl:otherwise>Cotejo incompleto</xsl:otherwise>
        </xsl:choose></xsl:variable>
        <span class="historica-cotejo historica-cotejo-{$estado}" title="{$etiqueta}. {$ayuda}">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" role="img" aria-label="{$etiqueta}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <xsl:choose>
                    <xsl:when test="$estado='coincide'"><path xmlns="http://www.w3.org/2000/svg" d="M3 8.5 6.5 12 13 4.5"/></xsl:when>
                    <xsl:when test="$estado='difiere'"><path xmlns="http://www.w3.org/2000/svg" d="M8 3v6m0 3.5v.1"/></xsl:when>
                    <xsl:otherwise><path xmlns="http://www.w3.org/2000/svg" d="M5.3 5.3a2.8 2.8 0 1 1 4.4 2.3C8.9 8.2 8 8.6 8 10m0 2.5v.1"/></xsl:otherwise>
                </xsl:choose>
            </svg>
        </span>
    </xsl:template>

    <xsl:template name="historica-celdas">
        <xsl:param name="datos"/>
        <xsl:param name="columnas"/>
        <xsl:param name="facturable" select="true()"/>
        <xsl:for-each select="$columnas">
            <xsl:variable name="campo" select="@campo"/>
            <xsl:variable name="valor">
                <xsl:choose>
                    <xsl:when test="$campo='rasurado' and not($datos/../@rasuradoVersion)">
                        <xsl:value-of select="$datos/@diferencia"/>
                    </xsl:when>
                    <xsl:when test="$campo='facturacion'">
                        <xsl:if test="$facturable and $datos/@ventaPrevia and $datos/@diferencia">
                            <xsl:value-of select="$datos/@ventaPrevia - $datos/@diferencia"/>
                        </xsl:if>
                    </xsl:when>
                    <xsl:otherwise><xsl:value-of select="$datos/@*[local-name()=$campo]"/></xsl:otherwise>
                </xsl:choose>
            </xsl:variable>
            <xsl:choose>
                <xsl:when test="$campo='depositoFecha'"><td class="text-end"><xsl:value-of select="$valor"/></td></xsl:when>
                <xsl:otherwise><xsl:call-template name="historica-importe">
                    <xsl:with-param name="valor" select="$valor"/>
                    <xsl:with-param name="clase" select="@clase"/>
                    <xsl:with-param name="referencia" select="$datos[self::dia]/@*[local-name()=concat($campo, 'Referencia') and $campo!='rasurado'] | $datos[self::dia and not(@*[local-name()=concat($campo, 'Referencia')])]/@*[local-name()=concat($campo, 'Excel') and ($campo='efectivo' or $campo='tarjeta' or $campo='propina')]"/>
                    <xsl:with-param name="fuente" select="$datos/@rasuradoFuente[$campo='rasurado']"/>
                    <xsl:with-param name="reportado" select="$datos/@rasuradoReferencia[$campo='rasurado'] | $datos/@rasuradoExcel[$campo='rasurado' and not(../@rasuradoReferencia)]"/>
                </xsl:call-template></xsl:otherwise>
            </xsl:choose>
        </xsl:for-each>
    </xsl:template>

    <xsl:template match="detalle">
        <xsl:param name="fecha"/>
        <xsl:if test="@borrados &gt; 0">
            <p class="small text-muted mb-2">Tickets borrados identificados: <xsl:value-of select="@borrados"/>.
                <xsl:if test="(@mostrarBorrados | ../@mostrarBorrados)='0'"> El filtro los oculta de la tabla.</xsl:if>
            </p>
        </xsl:if>
        <xsl:choose>
            <xsl:when test="ticket">
                <p class="small text-muted mb-2">Tickets borrados, renumerados o por conciliar entre respaldos.</p>
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-2">
                        <thead><tr>
                            <xsl:if test="not($fecha)"><th scope="col">Fecha</th></xsl:if>
                            <th scope="col">Sucursal</th><th scope="col">Cheque</th><th scope="col">Folio previo</th>
                            <th scope="col">Folio del corte</th><th scope="col">Estado</th>
                            <th scope="col" class="text-end">Importe previo</th><th scope="col" class="text-end">Importe del corte</th>
                        </tr></thead>
                        <tbody><xsl:for-each select="ticket"><tr>
                            <xsl:if test="not($fecha)"><td><xsl:value-of select="@fecha"/></td></xsl:if>
                            <td><xsl:value-of select="@sucursal"/></td>
                            <td><xsl:if test="@serie='1'">A-</xsl:if><xsl:value-of select="@cheque"/></td>
                            <td><xsl:value-of select="@folioPrevio"/></td><td><xsl:value-of select="@folioOficial"/></td>
                            <td><xsl:choose>
                                <xsl:when test="@estado='Borrado'"><span class="badge bg-warning text-dark">Borrado</span></xsl:when>
                                <xsl:otherwise><xsl:value-of select="@estado"/></xsl:otherwise>
                            </xsl:choose></td>
                            <xsl:call-template name="historica-importe"><xsl:with-param name="valor" select="@importePrevio"/></xsl:call-template>
                            <xsl:call-template name="historica-importe"><xsl:with-param name="valor" select="@importeOficial"/></xsl:call-template>
                        </tr></xsl:for-each></tbody>
                    </table>
                </div>
                <xsl:if test="@paginas &gt; 1">
                    <nav class="d-flex gap-2 align-items-center" aria-label="Páginas de cambios entre respaldos">
                        <xsl:call-template name="historica-pagina"><xsl:with-param name="fecha" select="$fecha"/><xsl:with-param name="pagina" select="@pagina - 1"/><xsl:with-param name="etiqueta" select="'Anterior'"/></xsl:call-template>
                        <span>Página <xsl:value-of select="@pagina"/> de <xsl:value-of select="@paginas"/></span>
                        <xsl:call-template name="historica-pagina"><xsl:with-param name="fecha" select="$fecha"/><xsl:with-param name="pagina" select="@pagina + 1"/><xsl:with-param name="etiqueta" select="'Siguiente'"/></xsl:call-template>
                    </nav>
                </xsl:if>
            </xsl:when>
            <xsl:otherwise>
                <p class="mb-0"><xsl:choose>
                    <xsl:when test="(@mostrarBorrados | ../@mostrarBorrados)='0' and @borrados &gt; 0">No hay otros cambios para mostrar.</xsl:when>
                    <xsl:when test="not(@comparado='1' or ../corte[@comparado='1'])">Falta un respaldo previo comparable para identificar cambios.</xsl:when>
                    <xsl:otherwise>Los respaldos comparados no muestran tickets borrados, renumerados ni por conciliar.</xsl:otherwise>
                </xsl:choose></p>
            </xsl:otherwise>
        </xsl:choose>
    </xsl:template>

    <xsl:template name="historica-pagina">
        <xsl:param name="fecha"/>
        <xsl:param name="pagina"/>
        <xsl:param name="etiqueta"/>
        <button type="button" class="btn btn-outline-secondary btn-sm" data-portal-page="{$pagina}">
            <xsl:choose>
                <xsl:when test="$fecha">
                    <xsl:attribute name="data-portal-day"><xsl:value-of select="$fecha"/></xsl:attribute>
                    <xsl:attribute name="onclick">this.dispatch('portal:dia')</xsl:attribute>
                </xsl:when>
                <xsl:otherwise><xsl:attribute name="onclick">this.dispatch('portal:pagina')</xsl:attribute></xsl:otherwise>
            </xsl:choose>
            <xsl:if test="$pagina &lt; 1 or $pagina &gt; @paginas"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>
            <xsl:value-of select="$etiqueta"/>
        </button>
    </xsl:template>

    <xsl:template name="historica-importe">
        <xsl:param name="valor"/>
        <xsl:param name="clase"/>
        <xsl:param name="fuente"/>
        <xsl:param name="reportado"/>
        <xsl:param name="referencia"/>
        <xsl:variable name="actual" select="number($valor)"/>
        <xsl:variable name="excel" select="number($referencia)"/>
        <xsl:variable name="cotejado" select="$actual=$actual and $excel=$excel"/>
        <xsl:variable name="coincide" select="round($actual * 100) = round($excel * 100)"/>
        <td>
            <xsl:attribute name="class">text-end text-nowrap <xsl:value-of select="$clase"/><xsl:if test="$cotejado"><xsl:choose>
                <xsl:when test="$coincide"> historica-importe-coincide</xsl:when>
                <xsl:otherwise> historica-importe-difiere</xsl:otherwise>
            </xsl:choose></xsl:if></xsl:attribute>
            <xsl:if test="$cotejado">
                <xsl:attribute name="title">
                    <xsl:choose><xsl:when test="$coincide">Coincide.</xsl:when><xsl:otherwise>No cuadra.</xsl:otherwise></xsl:choose>
                    <xsl:text> Referencia </xsl:text><xsl:value-of select="format-number($excel, '$#,##0.00;-$#,##0.00')"/>
                    <xsl:text> · Actual </xsl:text><xsl:value-of select="format-number($actual, '$#,##0.00;-$#,##0.00')"/>
                    <xsl:text> · Diferencia (actual menos referencia) </xsl:text><xsl:value-of select="format-number((round($actual * 100) - round($excel * 100)) div 100, '$#,##0.00;-$#,##0.00')"/>
                </xsl:attribute>
            </xsl:if>
            <xsl:if test="$fuente">
                <xsl:attribute name="title">
                    <xsl:choose>
                        <xsl:when test="$fuente='excel'">Rasurado reportado en Excel</xsl:when>
                        <xsl:when test="$fuente='mixto'">Rasurado de Excel y respaldos de distintas sucursales</xsl:when>
                        <xsl:otherwise>Rasurado por comparación de respaldos</xsl:otherwise>
                    </xsl:choose>
                    <xsl:if test="$fuente='respaldos' and $reportado and number($reportado) != number($valor)">
                        <xsl:text>. Importe en Excel </xsl:text>
                        <xsl:value-of select="format-number($reportado, '$#,##0.00;-$#,##0.00')"/>
                    </xsl:if>
                </xsl:attribute>
            </xsl:if>
            <xsl:choose>
                <xsl:when test="normalize-space($valor) != ''"><xsl:value-of select="format-number($valor, '$#,##0.00;-$#,##0.00')"/></xsl:when>
                <xsl:otherwise>—</xsl:otherwise>
            </xsl:choose>
            <!--<xsl:if test="$fuente='excel' or $fuente='mixto'">
                <sup aria-label="Importe reportado en Excel">*</sup>
            </xsl:if>-->
        </td>
    </xsl:template>
</xsl:stylesheet>
