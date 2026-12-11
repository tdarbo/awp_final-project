<template>
  <div
    ref="modal"
    class="modal d-block"
    tabindex="-1"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    @keydown.esc="$emit('close')"
    @mousedown.self="$emit('close')"
  >
    <div class="modal-dialog modal-dialog-scrollable modal-fullscreen-sm-down" :class="sizeClass">
      <div class="modal-content">
        <div class="modal-header">
          <h2 :id="titleId" class="modal-title h5">{{ title }}</h2>
          <button type="button" class="btn-close" aria-label="Fermer" @click="$emit('close')"></button>
        </div>
        <slot></slot>
      </div>
    </div>
  </div>
  <div class="modal-backdrop fade show"></div>
</template>

<script>
// Modale pilotée par Vue (v-if dans le parent) avec les classes Bootstrap,
// sans le JavaScript de Bootstrap qui manipulerait le DOM dans le dos de Vue.
let counter = 0

export default {
  name: 'ModalDialog',
  props: {
    title: { type: String, required: true },
    size: { type: String, default: '' }, // '', 'sm', 'lg'
  },
  emits: ['close'],
  data() {
    counter += 1
    return { titleId: `modal-title-${counter}` }
  },
  computed: {
    sizeClass() {
      return this.size ? `modal-${this.size}` : ''
    },
  },
  mounted() {
    document.body.classList.add('modal-open')
    this.previousFocus = document.activeElement
    // Focus sur le premier champ (ou la modale) pour le clavier
    const root = this.$refs.modal
    const field = root.querySelector('input:not([type=hidden]):not([disabled]):not(.btn-check), select, textarea')
    ;(field || root).focus()
  },
  unmounted() {
    document.body.classList.remove('modal-open')
    this.previousFocus?.focus?.()
  },
}
</script>
