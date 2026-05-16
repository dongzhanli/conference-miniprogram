<template>
  <div class="page">
    <h2>财务统计</h2>
    <el-card>总收入：¥{{ stats.total || 0 }}</el-card>
    <el-table :data="stats.by_day" style="margin-top:20px">
      <el-table-column prop="day" label="日期"/>
      <el-table-column prop="amount" label="金额"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const stats = ref({});
onMounted(async () => { const { data } = await axios.get('/api/admin/finance/stats'); stats.value = data.data || {}; });
</script>
