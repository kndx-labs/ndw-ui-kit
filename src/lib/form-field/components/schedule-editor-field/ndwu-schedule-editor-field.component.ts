import {ChangeDetectionStrategy, Component, OnInit, input} from '@angular/core';
import {NgControl} from '@angular/forms';
import {
  NDWU_DEFAULT_WEEK_DAYS,
  NDWU_SCHEDULE_EDITOR_MODE,
  NDWU_SCHEDULE_EDITOR_SIZING,
  NdwuScheduleEditorComponent,
  type NdwuScheduleEditorLayout,
  type NdwuScheduleEditorMode,
  type NdwuScheduleEditorSizing,
  type NdwuScheduleValue,
  type NdwuWeekDay,
} from '@ndw-ui-kit/core/widgets';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {setValueAccessor, syncIsInvalid} from '../../form-field.utils';

@Component({
  selector: 'ndwu-schedule-editor-field',
  templateUrl: './ndwu-schedule-editor-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.min-height]': '"0"',
  },
  imports: [NdwuScheduleEditorComponent],
})
export class NdwuScheduleEditorFieldComponent extends NdwuFormFieldBase<NdwuScheduleValue> implements OnInit {
  public readonly forceLayout = input<NdwuScheduleEditorLayout | null>(null);
  public readonly mode = input<NdwuScheduleEditorMode>(NDWU_SCHEDULE_EDITOR_MODE.FULL);
  public readonly sizing = input<NdwuScheduleEditorSizing>(NDWU_SCHEDULE_EDITOR_SIZING.SCALE);
  public readonly weekDays = input(
    NDWU_DEFAULT_WEEK_DAYS,
    {transform: (value: NdwuWeekDay[] | null | undefined) => value ?? NDWU_DEFAULT_WEEK_DAYS},
  );

  constructor(
    // eslint-disable-next-line @angular-eslint/prefer-inject -- overrides the base NgControl; changing it is a breaking change
    protected override ngControl: NgControl,
  ) {
    super({});
    setValueAccessor(this.ngControl, this);
  }

  public ngOnInit(): void {
    const control = this.ngControl?.control;

    if (!control) {
      return;
    }

    syncIsInvalid(control, this.isInvalid, this.destroyRef);
  }

  public onValueChange(value: NdwuScheduleValue): void {
    this.handleChange(value);
  }
}
