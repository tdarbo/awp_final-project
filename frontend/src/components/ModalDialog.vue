<template>
  <div
    ref="modal"
    class="modal d-block"
    tabindex="-1"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    @mousedown.self="$emit('close')"
  >
    <div class="modal-dialog modal-dialog-scrollable modal-fullscreen-sm-down" :class="sizeClass">
      <div class="modal-content">
        <div class="modal-header">
          <h2 :id="titleId" class="modal-title h5">{{ title }}</h2>
          <button type="button" class="btn-close" aria-label="Close" @click="$emit('close')"></button>
        </div>
        <slot></slot>
      </div>
    </div>
  </div>
  <div class="modal-backdrop fade show"></div>
</template>

<script>
// Vue-driven modal (v-if in the parent) using Bootstrap classes,
// without Bootstrap's JavaScript, which would change the DOM behind Vue's back.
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
    // Escape closes the modal, even if focus has left it
    // (a button disabled while submitting loses focus)
    this.onKeydown = (event) => {
      if (event.key === 'Escape') this.$emit('close')
    }
    document.addEventListener('keydown', this.onKeydown)
    document.body.classList.add('modal-open')
    this.previousFocus = document.activeElement
    // Focus the first field (or the modal) for keyboard users
    const root = this.$refs.modal
    const field = root.querySelector('input:not([type=hidden]):not([disabled]):not(.btn-check), select, textarea')
    ;(field || root).focus()
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKeydown)
    document.body.classList.remove('modal-open')
    this.previousFocus?.focus?.()
  },
}
</script>
