<template>
  <div class="page">
    <el-button type="primary" @click="showDlg=true">新建会议</el-button>
    <el-table :data="list" style="margin-top:20px">
      <el-table-column prop="id" label="ID" width="60"/>
      <el-table-column prop="title" label="标题"/>
      <el-table-column prop="start_time" label="开始时间"/>
      <el-table-column prop="status" label="状态"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const list = ref([]);
const showDlg = ref(false);
onMounted(async () => { const { data } = await axios.get('/api/admin/conferences'); list.value = data.data || []; });
</script>
