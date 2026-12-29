import {
  Directive,
  ElementRef,
  ErrorHandler,
  HostListener,
  Injector,
  OnDestroy,
  type Provider,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {normalizeClass} from '@ndw-ui-kit/core/utils';
import {isFocusVisible} from './focus-visible';
import {
  NDWU_POPOVER_CONTROLLER_FACTORY,
  type NdwuPopoverController,
  type NdwuPopoverControllerFactory,
} from './ndwu-popover-controller';
import {NDWU_POPOVER_DEFAULT_CONTENT, NDWU_POPOVER_TRIGGER_DEFAULTS} from './ndwu-popover.tokens';
import type {
  NdwuDynamicContent,
  NdwuPopoverConfig,
  NdwuPopoverOrigin,
  NdwuPopoverTriggerType,
} from './ndwu-popover.types';
import {NdwuTapGestureDetector} from './ndwu-tap-gesture-detector';
import {NdwuPopoverInteractionController, type NdwuPopoverInteractionCtx} from './ndwu-popover-interaction-controller';
import {type NdwuPopoverFinishState, NdwuPopoverSession} from './ndwu-popover-session';

export interface NdwuOverlayConfig {
  providers: Provider[];
  controllerConfig?: Record<string, unknown>;
  restoreFocus?: boolean;
  /** Default overlay origin; an `originPoint`/`originElement` passed to `open()` takes precedence. */
  originPoint?: NdwuPopoverConfig['originPoint'];
  originElement?: NdwuPopoverConfig['originElement'];
}

/**
 * Generic directive that can be placed on any trigger element to open an overlay (popover).
 * Supports template-driven usage (via inputs) or imperative API (open/close/toggle with config).
 * No hardcoded ARIA — consumers configure via host bindings.
 *
 * The overlay controller factory can be provided in two ways:
 * 1. `[popoverControllerFactory]` input — preferred for direct usage in templates.
 * 2. `NDWU_POPOVER_CONTROLLER_FACTORY` DI token — used by wrapper directives (e.g. ndwuTooltip).
 * Input takes precedence. If neither is provided, `open()` throws.
 */
@Directive({
  selector: '[ndwuPopoverTrigger]',
  exportAs: 'ndwuPopoverTrigger',
})
export class NdwuPopoverTriggerDirective implements OnDestroy {
  protected readonly injectedControllerFactory = inject(NDWU_POPOVER_CONTROLLER_FACTORY, {optional: true});
  protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly injector = inject(Injector);
  protected readonly errorHandler = inject(ErrorHandler);
  protected readonly defaultContentFactory = inject(NDWU_POPOVER_DEFAULT_CONTENT, {optional: true});
  protected readonly triggerDefaults = inject(NDWU_POPOVER_TRIGGER_DEFAULTS, {optional: true});
  protected readonly tapGestureDetector = inject(NdwuTapGestureDetector);

  /** Optional content for template-driven usage. When null, use imperative open()/toggle(). */
  public readonly ndwuPopoverTrigger = input<NdwuDynamicContent<unknown> | null>(null);

  /**
   * Trigger type(s). Can combine e.g. ['hover', 'focus'] for tooltip. Fallback: trigger defaults token, then 'click'.
   * 'focus' opens only on :focus-visible focus (keyboard, or programmatic focus after keyboard); text inputs also
   * match :focus-visible on mouse click, so a focus tooltip on an input still opens on click.
   */
  public readonly triggerOn = input<NdwuPopoverTriggerType | NdwuPopoverTriggerType[] | undefined>(undefined);

  /** Show delay in ms (hover/focus). Fallback: trigger defaults token, then 0. */
  public readonly showDelay = input<number | undefined>(undefined);

  /** Hide delay in ms (hover/focus). Fallback: trigger defaults token, then 150. */
  public readonly hideDelay = input<number | undefined>(undefined);

  /** Context for content (template-driven). */
  public readonly popoverContext = input<unknown>(undefined);

  /** Additional DI providers for overlay (template-driven). */
  public readonly popoverProviders = input<Provider[]>([]);

  /** Additional CSS class(es) for overlay pane, added alongside the controller's kit panel class. Fallback: trigger defaults token, then []. */
  public readonly popoverClass = input<string | string[] | undefined>(undefined);

  /** Min width for desktop floating element. Default: 0. */
  public readonly popoverMinWidth = input<number>(0);

  /** Whether to trap focus in overlay. Fallback: trigger defaults token, then false. */
  public readonly popoverTrapFocus = input<boolean | undefined>(undefined);

  /** When true, clicking origin while open closes the popover. Only applies to 'click' trigger. Default: true. Pointer clicks only; Enter/Space on the origin still toggle. */
  public readonly popoverCloseOnOriginClick = input<boolean>(true);

  /** Disables the trigger. */
  public readonly disabled = input<boolean>(false);

  /**
   * When false (default), suppresses hover-triggered opening that is a direct result
   * of a recent tap on touch devices. When true, hover tooltips are allowed to open
   * on tap as well.
   */
  public readonly showOnTap = input<boolean>(false);

  /**
   * Optional controller factory for the overlay. Takes precedence over the
   * `NDWU_POPOVER_CONTROLLER_FACTORY` DI token. Use this input for direct
   * usage (e.g. `[popoverControllerFactory]="ndwuCreateDropdownController"`). The DI
   * token path is used by wrapper directives like `ndwuTooltip`.
   */
  public readonly popoverControllerFactory = input<NdwuPopoverControllerFactory | undefined>(undefined);

  protected readonly effectiveTriggerOn = computed<NdwuPopoverTriggerType | NdwuPopoverTriggerType[]>(() => {
    return this.triggerOn() ?? this.triggerDefaults?.triggerOn ?? ['click'];
  });

  protected readonly effectiveShowDelay = computed<number>(() => {
    return this.showDelay() ?? this.triggerDefaults?.showDelay ?? 0;
  });

  protected readonly effectiveHideDelay = computed<number>(() => {
    return this.hideDelay() ?? this.triggerDefaults?.hideDelay ?? 150;
  });

  protected readonly effectivePopoverClass = computed<string | string[]>(() => {
    return this.popoverClass() ?? this.triggerDefaults?.popoverClass ?? [];
  });

  protected readonly effectivePopoverTrapFocus = computed<boolean>(() => {
    return this.popoverTrapFocus() ?? this.triggerDefaults?.popoverTrapFocus ?? false;
  });

  public readonly opened = output<void>();
  public readonly closed = output<void>();

  public readonly isOpen = signal<boolean>(false);

  protected controller: NdwuPopoverController | null = null;

  protected session: NdwuPopoverSession | null = null;

  protected overlayConfigFactory: (() => NdwuOverlayConfig) | null = null;

  protected originHovered = false;

  protected restoringFocus = false;

  public registerOverlayConfig(factory: () => NdwuOverlayConfig): void {
    this.overlayConfigFactory = factory;
  }

  protected readonly interaction: NdwuPopoverInteractionController = new NdwuPopoverInteractionController(
    {
      isOpen: () => this.isOpen(),
      hasTriggerType: (t) => this.hasTriggerType(t),
      getSession: () => this.session,
      getOverlayElement: () => this.controller?.getOverlayElement() ?? null,
      getTriggerElement: () => this.elementRef.nativeElement,
      isOriginHovered: () => this.originHovered,

      getShowDelay: () => this.effectiveShowDelay(),
      show: (bridge) => this.openScheduled(bridge),

      getHideDelay: () => this.effectiveHideDelay(),
      hide: () => this.session?.finish('hover'),
      dismissOutside: () => this.session?.finish('outside'),
    } satisfies NdwuPopoverInteractionCtx,
  );

  @HostListener('click')
  protected onClick(): void {
    if (this.disabled() || !this.hasTriggerType('click')) {
      return;
    }

    if (this.session?.config.closeOnOriginClick === false) {
      return;
    }

    const content = this.resolveContent();

    if (content) {
      this.toggle();
    }
  }

  @HostListener('keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (event.key === 'Escape' && this.isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.session?.finish('escape');

      return;
    }

    if (!this.hasTriggerType('click')) {
      return;
    }

    if (this.isTextInputTarget(event.target as HTMLElement)) {
      return;
    }

    if (this.isActivationKey(event)) {
      event.preventDefault();

      const content = this.resolveContent();

      if (content) {
        this.toggle();
      }
    }
  }

  @HostListener('mouseenter')
  protected onMouseEnter(): void {
    this.originHovered = true;

    if (this.disabled() || !this.hasTriggerType('hover')) {
      return;
    }

    if (!this.showOnTap() && this.tapGestureDetector.isRecentTouch()) {
      return;
    }

    this.interaction.scheduleShow(false);
  }

  @HostListener('mouseleave')
  protected onMouseLeave(): void {
    this.originHovered = false;

    if (this.hasTriggerType('hover')) {
      this.interaction.scheduleHide();
    }
  }

  @HostListener('focus')
  protected onFocus(): void {
    if (this.restoringFocus) {
      return;
    }

    if (!this.disabled() && this.hasTriggerType('focus') && isFocusVisible(this.elementRef.nativeElement)) {
      this.interaction.scheduleShow(false);
    }
  }

  @HostListener('blur')
  protected onBlur(): void {
    if (this.hasTriggerType('focus')) {
      this.interaction.scheduleHide();
    }
  }

  public ngOnDestroy(): void {
    this.interaction.cancelScheduledShow();
    this.session?.finish('destroy');
  }

  public open(config: NdwuPopoverConfig): void {
    this.openSession(config, false);
  }

  public close(options?: {focusOrigin?: boolean}): void {
    this.interaction.cancelScheduledShow();
    this.session?.finish('explicit', options?.focusOrigin);
  }

  /**
   * Opens after `showDelay`, like a hover on the host. For triggers whose targets aren't the host
   * (e.g. `triggerOn="manual"` with one popover for many targets). When already open, only cancels
   * a pending hide, so moving between targets keeps the overlay open.
   */
  public scheduleShow(): void {
    if (this.disabled()) {
      return;
    }

    this.interaction.scheduleShow(!this.isOpen());
  }

  /** Closes after `hideDelay`, unless the pointer moves onto the overlay or `scheduleShow()` is called. */
  public scheduleHide(): void {
    this.interaction.scheduleHide();
  }

  /** Re-anchors the open overlay to another origin without closing it (if the controller supports it). */
  public setOrigin(origin: NdwuPopoverOrigin): void {
    if (this.isOpen()) {
      this.controller?.setOrigin(origin);
    }
  }

  /**
   * Toggle: open if closed, close if open.
   * Uses config when opening (imperative) or current inputs (template-driven).
   */
  public toggle(config?: NdwuPopoverConfig): void {
    if (this.disabled()) {
      return;
    }

    if (this.isOpen()) {
      this.close();

      return;
    }

    if (config) {
      this.open(config);

      return;
    }

    const resolvedContent = this.resolveContent();

    if (resolvedContent) {
      this.open({content: resolvedContent});
    }
  }

  protected hasTriggerType(type: NdwuPopoverTriggerType): boolean {
    const on = this.effectiveTriggerOn();
    const arr = Array.isArray(on) ? on : [on];

    return arr.includes(type);
  }

  protected resolveContent(): NdwuDynamicContent<unknown> | null {
    return this.ndwuPopoverTrigger() ?? this.defaultContentFactory?.() ?? null;
  }

  protected isTextInputTarget(target: HTMLElement): boolean {
    return (
      target.tagName === 'INPUT'
      || target.tagName === 'TEXTAREA'
      || target.isContentEditable
    );
  }

  protected isActivationKey(event: KeyboardEvent): boolean {
    return event.key === ' ' || event.key === 'Enter';
  }

  protected ensureController(): NdwuPopoverController {
    if (!this.controller) {
      const factory = this.popoverControllerFactory() ?? this.injectedControllerFactory;

      if (!factory) {
        const chunks = [
          'NdwuPopoverTriggerDirective: no controller factory provided.',
          'Pass [popoverControllerFactory] input or provide NDWU_POPOVER_CONTROLLER_FACTORY token.',
        ];

        throw new Error(chunks.join(' '));
      }

      this.controller = factory(this.elementRef, this.injector);
    }

    return this.controller;
  }

  protected openSession(config: NdwuPopoverConfig, bridge: boolean): void {
    if (this.disabled()) {
      return;
    }

    if (this.isOpen()) {
      this.interaction.cancelScheduledHide();

      return;
    }

    const controller = this.ensureController();
    const session = this.startSession(controller, this.resolveConfig(config));

    try {
      controller.open(session.config, session);
    } catch (error) {
      this.abortSession(session);

      throw error;
    }

    if (!session.isActive) {
      return;
    }

    session.isOpened = true;
    this.opened.emit();

    if (!session.isActive) {
      return;
    }

    this.interaction.attach(session, {
      hoverBridge: bridge || this.hasTriggerType('hover') || this.hasTriggerType('focus'),
      outsideClick: this.hasTriggerType('click') && !controller.dismissesOnOutsideClick,
      focusout: this.hasTriggerType('focus'),
    });
  }

  protected startSession(controller: NdwuPopoverController, resolved: NdwuPopoverConfig): NdwuPopoverSession {
    this.interaction.cancelScheduledShow();

    const session = new NdwuPopoverSession(
      resolved,
      this.injector,
      () => controller.getOverlayElement(),
      (finished, state) => this.onSessionFinished(finished, state),
    );

    this.session = session;
    this.isOpen.set(true);

    return session;
  }

  protected abortSession(session: NdwuPopoverSession): void {
    try {
      session.finish('error');
    } catch (cleanupError) {
      this.errorHandler.handleError(cleanupError);
    }
  }

  protected resolveConfig(config: NdwuPopoverConfig): NdwuPopoverConfig {
    const wrapper = this.overlayConfigFactory?.();
    const hasCallerOrigin = config.originPoint !== undefined || config.originElement !== undefined;
    const originSource = hasCallerOrigin ? config : wrapper;
    const originPoint = originSource?.originPoint;
    const originElement = originSource?.originElement;
    const hasControllerConfig = wrapper?.controllerConfig !== undefined || config.controllerConfig !== undefined;

    return {
      content: config.content,
      context: config.context ?? this.popoverContext(),
      providers: [...this.popoverProviders(), ...(wrapper?.providers ?? []), ...(config.providers ?? [])],
      panelClass: config.panelClass ?? normalizeClass(this.effectivePopoverClass(), ''),
      minWidth: config.minWidth ?? this.popoverMinWidth(),
      trapFocus: config.trapFocus ?? this.effectivePopoverTrapFocus(),
      closeOnOriginClick: config.closeOnOriginClick ?? this.popoverCloseOnOriginClick(),
      restoreFocus: config.restoreFocus ?? wrapper?.restoreFocus ?? true,
      ...(originPoint !== undefined ? {originPoint} : {}),
      ...(originElement !== undefined ? {originElement} : {}),
      ...(hasControllerConfig ? {controllerConfig: {...wrapper?.controllerConfig, ...config.controllerConfig}} : {}),
    };
  }

  protected onSessionFinished(session: NdwuPopoverSession, state: NdwuPopoverFinishState): void {
    if (this.session !== session) {
      return;
    }

    const emitClosed = session.isOpened && state.reason !== 'destroy';
    const restore = this.shouldRestoreFocus(session, state);
    const focusOptions: FocusOptions | undefined = state.reason === 'origin-hidden' ? {preventScroll: true} : undefined;

    this.session = null;
    this.interaction.cancelScheduledShow();
    this.isOpen.set(false);

    if (restore) {
      this.restoreFocus(session.focusSnapshot, focusOptions);
    }

    if (emitClosed) {
      this.closed.emit();
    }
  }

  protected shouldRestoreFocus(session: NdwuPopoverSession, state: NdwuPopoverFinishState): boolean {
    if (session.config.restoreFocus === false) {
      return false;
    }

    switch (state.reason) {
      case 'explicit':
        return state.focusOrigin ?? true;
      case 'escape':
      case 'origin-click':
        return true;
      case 'hover':
        return state.focusInPane;
      case 'outside':
      case 'detached':
        return this.isFocusOrphaned(session, state);
      case 'origin-hidden':
        return this.isFocusOrphaned(session, state);
      case 'destroy':
        return this.isFocusOrphaned(session, state) && this.elementRef.nativeElement.isConnected;
      case 'error':
        return false;
    }
  }

  protected isFocusOrphaned(session: NdwuPopoverSession, {focusInPane, focusLost}: NdwuPopoverFinishState): boolean {
    if (focusInPane) {
      return true;
    }

    if (!focusLost) {
      return false;
    }

    const snapshot = session.focusSnapshot;
    const heldFocus = snapshot !== null && snapshot !== document.body;

    return heldFocus || session.config.trapFocus === true;
  }

  protected restoreFocus(snapshot: Element | null, options?: FocusOptions): void {
    const host = this.elementRef.nativeElement;
    const focusable = snapshot instanceof HTMLElement || snapshot instanceof SVGElement;

    this.restoringFocus = true;

    try {
      host.focus(options);

      if (document.activeElement !== host && focusable && snapshot.isConnected) {
        snapshot.focus(options);
      }
    } finally {
      this.restoringFocus = false;
    }
  }

  protected openScheduled(bridge: boolean): void {
    if (this.disabled() || this.isOpen()) {
      return;
    }

    const resolvedContent = this.resolveContent();

    if (resolvedContent) {
      this.openSession({content: resolvedContent}, bridge);
    }
  }
}
