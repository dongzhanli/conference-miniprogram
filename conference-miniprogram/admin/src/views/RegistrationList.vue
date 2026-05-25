<template>
  <div class="page">
    <h2>报名管理</h2>
    <el-table :data="list" style="margin-top:20px">
      <el-table-column prop="id" label="ID" width="60"/>
      <el-table-column prop="user_name" label="姓名"/>
      <el-table-column prop="conference_title" label="会议"/>
      <el-table-column prop="status" label="状态"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const list = ref([]);
onMounted(async () => { const { data } = await axios.get('/api/admin/registrations'); list.value = data.data || []; });
</script>
