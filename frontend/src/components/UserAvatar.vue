<template>
  <span
    class="user-avatar"
    :class="{ inactive: user.isActive === false }"
    :style="avatarStyle"
    :title="user.displayName"
    role="img"
    :aria-label="user.displayName"
  >{{ initials }}</span>
</template>

<script>
// Round badge: the roommate's initials on their colour
export default {
  name: 'UserAvatar',
  props: {
    user: { type: Object, required: true },
    size: { type: Number, default: 28 },
  },
  computed: {
    initials() {
      return (this.user.displayName || '?')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join('')
    },
    color() {
      return /^#[0-9a-f]{6}$/i.test(this.user.color || '') ? this.user.color : '#6c757d'
    },
    // Black or white text depending on the colour's brightness (contrast)
    textColor() {
      const hex = this.color.slice(1)
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b
      return luminance > 0.6 ? '#212529' : '#ffffff'
    },
    avatarStyle() {
      return {
        backgroundColor: this.color,
        color: this.textColor,
        width: `${this.size}px`,
        height: `${this.size}px`,
        fontSize: `${Math.round(this.size * 0.4)}px`,
      }
    },
  },
}
</script>
