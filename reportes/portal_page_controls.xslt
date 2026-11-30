<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns="http://www.w3.org/1999/xhtml"
    xmlns:session="http://panax.io/session"
    exclude-result-prefixes="session">
    <xsl:import href="~/widgets/page_controls.xslt"/>
    <xsl:param name="session:user_login"/>

    <xsl:template match="factura-global" priority="1">
        <xsl:variable name="cliente" select="@modo='cliente'"/>
        <style><![CDATA[
            #shell > footer:has(.fg-summary-row) { display: flex !important; align-items: center; }
            #shell > footer:has(.fg-summary-row) > #page_controls { flex: 1 1 100%; min-width: 0; }
            #shell > footer [id="page_controls"]:has(> .fg-summary-row) { width: 100%; min-width: 0; }
            #shell > footer [id="page_controls"]:has(> .fg-summary-row) > [is="selection-summary"] { display: none; }
            #shell > footer:has(.fg-summary-row) > #shell_buttons { display: none !important; }
            .fg-summary-row { width: 100%; margin: 0; }
            .fg-summary-row .card-body { justify-content: space-between; align-items: center; }
            .fg-summary-row .ms-auto { flex-wrap: wrap; align-items: center; justify-content: flex-end; }
        ]]></style>
        <div class="row g-3 align-items-center fg-summary-row" role="group" aria-label="Resumen y acciones de facturación">
            <div class="col">
                <div class="card-body py-2 d-flex flex-wrap gap-3 align-items-center">
                    <div class="ms-auto d-flex gap-2">
                        <xsl:if test="not($cliente)">
                        <button id="fg-btn-unselect-all" class="btn btn-light btn-sm">Quitar todos</button>
                        <button id="fg-btn-select-all" class="btn btn-light btn-sm">Seleccionar todos</button>
                        <button id="fg-btn-unselect-visible" class="btn btn-light btn-sm">Quitar visibles</button>
                        <button id="fg-btn-select-visible" class="btn btn-light btn-sm">Seleccionar visibles</button>
                        </xsl:if>
                        <button id="fg-btn-clear" class="btn btn-outline-secondary btn-sm" disabled="disabled">Borrar selección</button>
                    </div>
                    <div class="ms-auto d-flex gap-3">
                        <div><strong>Tickets:</strong> <span id="fg-ticketcount" xo-static="self::*">0</span></div>
                        <div><strong>Seleccionados:</strong> <span id="fg-sel-count" xo-static="self::*">0</span></div>
                        <div><strong>Subtotal:</strong> <span id="fg-sum-subtotal" xo-static="self::*">$0.00</span></div>
                        <div><strong>IVA:</strong> <span id="fg-sum-iva" xo-static="self::*">$0.00</span></div>
                        <div><strong>IEPS:</strong> <span id="fg-sum-ieps" xo-static="self::*">$0.00</span></div>
                        <div><strong>Total:</strong> <span id="fg-sum-total" xo-static="self::*" class="fw-semibold">$0.00</span></div>
                        <button id="fg-btn-invoice" class="btn btn-primary btn-sm" disabled="disabled"><xsl:choose><xsl:when test="$cliente">Facturar ticket</xsl:when><xsl:otherwise>Facturar selección</xsl:otherwise></xsl:choose></button>
                        <xsl:if test="not($cliente)"><button id="fg-btn-prefactura" class="btn btn-outline-primary btn-sm" disabled="disabled">Generar pre-factura</button></xsl:if>
                    </div>
                </div>
            </div>
        </div>
    </xsl:template>

    <xsl:template match="reporte[@modulo='ventas']" priority="1">
        <xsl:if test="normalize-space($session:user_login) != '' and translate(normalize-space($session:user_login),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz') != 'mayorga' and @tenant='historica' and ventas-historica">
            <xsl:variable name="desde" select="substring(ventas-historica/@desde,1,7)"/>
            <xsl:variable name="hasta" select="substring(ventas-historica/@hasta,1,7)"/>
            <xsl:variable name="pendiente" select="@mes-cargando"/>
            <nav class="historica-meses" aria-label="Meses de los reportes de La Histórica" xo-scope="/*">
                <style><![CDATA[
                    #shell > footer:has(.historica-meses) { display: flex !important; }
                    #shell > footer:has(.historica-meses) > #page_controls { flex: 1 1 auto; width: 100%; min-width: 0; }
                    #shell > footer [id="page_controls"]:has(> .historica-meses) { width: 100%; min-width: 0; }
                    #shell > footer [id="page_controls"]:has(> .historica-meses) > [is="selection-summary"] { display: none; }
                    .historica-meses { display: flex; gap: .25rem; max-width: 100%; overflow-x: auto; padding: .25rem .2rem; }
                    .historica-meses button { flex: 0 0 auto; border: 1px solid #a9b4c0; border-radius: .3rem .3rem 0 0;
                        background: #f1f4f7; color: #203447; padding: .4rem .7rem; font-size: .76rem; font-weight: 600; white-space: nowrap; }
                    .historica-meses button:hover { background: #e3edf7; }
                    .historica-meses button[aria-current="date"] { background: #dcedf9; border-color: #517aa1; box-shadow: inset 0 -3px #185688; }
                ]]></style>
                <xsl:for-each select="periodos/mes">
                    <xsl:sort select="@id" data-type="text" order="descending"/>
                    <button type="button" data-portal-month="{@id}" onclick="this.dispatch('portal:mes')">
                        <xsl:if test="@id=$pendiente or (not($pendiente) and @id=$desde and @id=$hasta)">
                            <xsl:attribute name="aria-current">date</xsl:attribute>
                        </xsl:if>
                        <xsl:if test="@id=$pendiente"><xsl:attribute name="aria-busy">true</xsl:attribute></xsl:if>
                        <xsl:value-of select="@titulo"/>
                    </button>
                </xsl:for-each>
            </nav>
        </xsl:if>
    </xsl:template>
</xsl:stylesheet>
