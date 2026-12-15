declare module "swagger-ui-dist/swagger-ui-bundle.js" {
  export default function SwaggerUIBundle(options: {
    url?: string;
    domNode?: HTMLElement | null;
    dom_id?: string;
    [key: string]: unknown;
  }): unknown;
}

declare module "swagger-ui-dist/swagger-ui.css";
