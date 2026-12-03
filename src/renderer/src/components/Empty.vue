<script setup lang="ts">
import { TextBlock } from 'winuionweb'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
  }>(),
  {}
)
</script>

<template>
  <div>
    <TextBlock :Text="props.title" FontSize="18" HorizontalAlignment="Center" />
    <TextBlock
      v-if="props.description"
      :Text="props.description"
      FontSize="13"
      Opacity="0.7"
      TextWrapping="Wrap"
      HorizontalAlignment="Center"
    />
  </div>
</template>
