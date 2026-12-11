import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  NavigationError,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
} from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.service';

registerLocaleData(localePt);

/**
 * Quando o site é atualizado com a página aberta, os arquivos da versão antiga deixam de existir e a tela
 * pedida não abre. Nesse caso recarrega a página já no endereço pedido (uma vez só, para não ficar em laço).
 */
function recarregarSeVersaoMudou(e: NavigationError): void {
  const mensagem = e.error instanceof Error ? e.error.message : String(e.error);
  if (!/dynamically imported module|importing a module script failed/i.test(mensagem)) return;
  const chave = 'recarregou-para-versao-nova';
  if (sessionStorage.getItem(chave) === e.url) return;
  sessionStorage.setItem(chave, e.url);
  location.assign(e.url);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withNavigationErrorHandler(recarregarSeVersaoMudou),
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
  ],
};
