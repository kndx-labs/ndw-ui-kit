import {Pipe, PipeTransform, inject} from '@angular/core';
import {DomSanitizer, SafeHtml} from '@angular/platform-browser';
import {marked} from 'marked';

@Pipe({
  name: 'parseMarkdownDocument',
})
export class MarkdownDocumentPipe implements PipeTransform {
  private sanitizer = inject(DomSanitizer);

  public transform(text: string): SafeHtml {
    return this.sanitize(this.processMarkdown(text));
  }

  private sanitize(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private processMarkdown(text: string): string {
    return marked.parse(
      text,
      {
        async: false,
        gfm: true,
      },
    );
  }
}
