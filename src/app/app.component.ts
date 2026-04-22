import { Component } from '@angular/core';
import { I18nService } from './core/i18n/i18n.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor(private i18n: I18nService) {
    this.i18n.init();
  }
}
