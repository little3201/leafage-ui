<script setup lang="ts">
import { Icon } from "@iconify/vue";
import type {
  ElDropdownItem,
  FormInstance,
  FormRules,
  TableInstance,
  TransferDirection,
  TransferKey,
  UploadRequestOptions
} from "element-plus";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  createUser,
  disableUser,
  enableUser,
  importUsers,
  modifyUser,
  removeUser,
  addRoles,
  removeRoles,
  retrieveUserRoles,
  retrieveUsers
} from "@/api/system/users";
import { retrieveRoles } from "@/api/system/roles";
import { actionTypes } from "@/constants";
import type { Filter, Pagination, User, Role } from "@/types";
import { actionIcon, exportToCSV, hasAction, visibleArray } from "@/utils";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const loading = ref<boolean>(false);
const datas = ref<Array<User>>([]);
const total = ref<number>(0);

const tableRef = ref<TableInstance>();
const pagination = reactive<Pagination>({
  page: 1,
  size: 10
});
const avatarUrl = "http://cdn.leafage.top/";

const saveLoading = ref<boolean>(false);
const visible = ref<boolean>(false);

const roleVisible = ref<boolean>(false);
const userRoles = ref<Array<number>>([]);
const roles = ref<Array<Role>>([]);

const importLoading = ref<boolean>(false);
const exportLoading = ref<boolean>(false);

const filter = reactive<Filter<User>>({
  username: { op: "like", value: undefined }
});

const formRef = ref<FormInstance>();
const initialValues: User = {
  id: null,
  username: "",
  fullName: "",
  email: ""
};
const form = ref<User>({ ...initialValues });

const rules = reactive<FormRules<typeof form>>({
  username: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.username") }),
      trigger: "blur"
    }
  ],
  fullName: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.fullName") }),
      trigger: "blur"
    }
  ],
  email: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.email") }),
      trigger: "blur"
    }
  ]
});

onMounted(async () => {
  await load();
});

function getAvatarUrl(username: string) {
  return `${avatarUrl}/${username}`;
}

/**
 * 分页变化
 * @param currentPage 当前页码
 * @param pageSize 分页大小
 */
async function pageChange(currentPage: number, pageSize: number) {
  pagination.page = currentPage;
  pagination.size = pageSize;
  await load();
}

/**
 * 加载列表
 */
async function load() {
  loading.value = true;

  try {
    const res = await retrieveUsers(pagination, filter);
    datas.value = res.data.content;
    total.value = res.data.page.totalElements;
  } catch (error) {
    datas.value = [];
    total.value = 0;

    throw error;
  } finally {
    loading.value = false;
  }
}

async function loadRoles() {
  try {
    const roleFilter = reactive<Filter<Role>>({
      enabled: { op: "eq", value: true }
    });
    const res = await retrieveRoles({ page: 1, size: 10 }, roleFilter);
    roles.value = res.data.content;
  } catch (error) {
    roles.value = [];

    throw error;
  }
}

async function loadUserRoles(id: number) {
  try {
    const res = await retrieveUserRoles(id);
    userRoles.value = res.data.map((item: Role) => item.id);
  } catch (error) {
    userRoles.value = [];

    throw error;
  }
}

/**
 * 导出
 */
function exportRows() {
  exportLoading.value = true;

  const selectedRows = tableRef.value?.getSelectionRows();
  if (selectedRows && selectedRows.length) {
    exportToCSV(selectedRows, "users");
  } else {
    exportToCSV(datas.value, "users");
  }
  exportLoading.value = false;
}

/**
 * 弹出框
 * @param row 数据
 */
function saveRow(row?: User) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

/**
 * 启用
 * @param row 数据
 */
async function enableRow(row: User) {
  const id = row.id;
  if (!id) return;

  try {
    const res = await enableUser(id);
    if (res.data) {
      row.enabled = true;
    }
    ElMessage.success(t("message.success", { action: t("action.enable") }));
  } catch (error) {
    ElMessage.error(t("message.error", { action: t("action.enable") }));
    throw error;
  }
}

/**
 * 停用
 * @param row 数据
 */
async function disableRow(row: User) {
  const id = row.id;
  if (!id) return;

  await ElMessageBox.confirm(t("tips.disableWarning"), t("tips.confirm"), {
    showCancelButton: false,
    confirmButtonType: "danger",
    confirmButtonClass: "w-full",
    confirmButtonText: t("tips.disableButtonText"),
    type: "warning"
  }).then(async () => {
    try {
      const res = await disableUser(id);
      if (res.data) {
        row.enabled = false;
      }
      ElMessage.success(t("message.success", { action: t("action.disable") }));
    } catch (error) {
      ElMessage.error(t("message.error", { action: t("action.disable") }));
      throw error;
    }
  });
}

/**
 * 弹出框
 * @param id 主键
 */
async function configRole(id: number) {
  form.value.id = id;
  await Promise.all([loadUserRoles(id), loadRoles()]);

  roleVisible.value = true;
}

/**
 * 表单提交
 */
async function onSubmit(formEl: FormInstance) {
  if (!formEl) return;

  const valid = await formEl.validate();
  if (valid) {
    try {
      saveLoading.value = true;
      if (form.value.id) {
        await modifyUser(form.value.id, form.value);
      } else {
        await createUser(form.value);
      }
      visible.value = false;

      ElMessage.success(
        t("message.success", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
      await load();
    } catch (error) {
      ElMessage.error(
        t("message.error", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
      throw error;
    } finally {
      saveLoading.value = false;
    }
  }
}

/**
 * 删除
 * @param id 主键
 * @param username 用户名
 */
async function removeRow(id: number, username: string) {
  await ElMessageBox.confirm(
    t("tips.removeWarning", { module: t("page.users"), data: username }),
    t("tips.confirm"),
    {
      showCancelButton: false,
      confirmButtonType: "danger",
      confirmButtonClass: "w-full",
      confirmButtonText: t("tips.removeButtonText"),
      type: "warning"
    }
  ).then(async () => {
    try {
      await removeUser(id);
      await load();
      ElMessage.success(t("message.success", { action: t("action.remove") }));
    } catch (error) {
      ElMessage.error(t("message.error", { action: t("action.remove") }));
      throw error;
    }
  });
}

/**
 * 导入
 */
function onUpload(options: UploadRequestOptions) {
  return importUsers(options.file);
}

/**
 * 关联角色
 * @param value 角色
 * @param direction 方向
 */
async function handleTransferRoleChange(
  value: TransferKey[],
  direction: TransferDirection,
  movedKeys: TransferKey[]
) {
  if (!form.value.id) return;
  try {
    if (direction === "right") {
      await addRoles(form.value.id, value as number[]);
    } else if (movedKeys.length) {
      await removeRoles(form.value.id, movedKeys as number[]);
    }

    await load();
  } catch (error) {
    ElMessage.error(t("message.error", { action: t("action.roles") }));
    throw error;
  }
}
</script>

<template>
  <ElCard>
    <ElRow :gutter="20" justify="space-between" class="mb-4">
      <ElCol :span="12">
        <ElInput
          v-model="filter.username!.value"
          clearable
          style="width: 240px"
          class="mr-4"
          :placeholder="$t('placeholder.search')"
        >
          <template #prefix>
            <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />
          </template>
        </ElInput>
        <ElButton
          title="search"
          plain
          :type="actionTypes['search']"
          @click="load()"
        >
          <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />{{
            $t("action.search")
          }}
        </ElButton>
      </ElCol>
      <ElCol :span="12" class="inline-flex! justify-end space-x-3">
        <ElButton
          v-if="hasAction($route.name, 'create')"
          title="create"
          :type="actionTypes['create']"
          @click="saveRow()"
        >
          <Icon :icon="actionIcon('create')" width="1.25em" height="1.25em" />{{
            $t("action.create")
          }}
        </ElButton>

        <ElUpload
          :limit="1"
          :auto-upload="false"
          :http-request="onUpload"
          :on-success="load"
          accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        >
          <ElButton
            v-if="hasAction($route.name, 'import')"
            v-loading="importLoading"
            title="import"
            :type="actionTypes['import']"
            plain
          >
            <Icon
              :icon="actionIcon('import')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.import") }}
          </ElButton>
        </ElUpload>

        <ElButton
          v-if="hasAction($route.name, 'export')"
          title="export"
          :type="actionTypes['export']"
          plain
          @click="exportRows"
          :loading="exportLoading"
        >
          <Icon :icon="actionIcon('export')" width="1.25em" height="1.25em" />{{
            $t("action.export")
          }}
        </ElButton>
      </ElCol>
    </ElRow>

    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="datas"
      row-key="id"
      table-layout="auto"
    >
      <ElTableColumn type="selection" />
      <ElTableColumn type="index" :label="$t('label.serial')" width="55" />
      <ElTableColumn prop="username" :label="$t('label.username')">
        <template #default="{ row }">
          <div class="flex items-center space-x-2">
            <ElAvatar
              :alt="row.fullName"
              :src="avatarUrl + row.username + '.jpg'"
            />
            <div class="inline-flex flex-col">
              <span class="text-sm">
                {{ row.fullName }}
              </span>
              <span class="text-xs text-(--el-text-color-secondary)">{{
                row.username
              }}</span>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn
        show-overflow-tooltip
        prop="email"
        :label="$t('label.email')"
      />
      <ElTableColumn prop="roles" :label="$t('label.roles')">
        <template #default="{ row }">
          <ElTag
            v-for="(item, index) in visibleArray<Role>(row.roles, 3)"
            :key="index"
            type="primary"
            class="mr-2"
          >
            {{ item.name }}
          </ElTag>
          <ElPopover
            v-if="row.roles && row.roles.length > 3"
            placement="top-start"
            trigger="hover"
          >
            <template #reference>
              <ElTag type="primary"> +{{ row.roles.length - 3 }} </ElTag>
            </template>
            <ElTag
              v-for="(item, index) in row.roles.slice(3)"
              :key="index"
              :type="actionTypes[item]"
              class="mb-2 mr-2"
            >
              {{ item.name }}
            </ElTag>
          </ElPopover>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="enabled" :label="$t('label.enabled')" sortable>
        <template #default="{ row }">
          <ElBadge
            is-dot
            :type="row.enabled ? 'success' : 'info'"
            class="mr-1"
          />
          <ElText :type="row.enabled ? 'success' : 'info'">{{
            row.enabled ? $t("label.yes") : $t("label.no")
          }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('label.actions')" width="250">
        <template #default="{ row }">
          <ElButton
            v-if="hasAction($route.name, 'modify')"
            title="modify"
            :type="actionTypes['modify']"
            link
            @click="saveRow(row)"
          >
            <Icon
              :icon="actionIcon('modify')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.modify") }}
          </ElButton>
          <ElButton
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            :type="actionTypes['remove']"
            link
            @click="removeRow(row.id, row.username)"
          >
            <Icon
              :icon="actionIcon('remove')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.remove") }}
          </ElButton>
          <ElDropdown trigger="click" class="ml-2">
            <ElButton link>
              <Icon
                :icon="actionIcon('more')"
                width="1.25em"
                height="1.25em"
              />{{ $t("action.more") }}
            </ElButton>
            <template #dropdown>
              <ElDropdownItem
                v-if="row.enabled && hasAction($route.name, 'disable')"
              >
                <ElButton
                  title="disable"
                  :type="actionTypes['disable']"
                  link
                  @click="disableRow(row)"
                >
                  <Icon
                    :icon="actionIcon('disable')"
                    width="1.25em"
                    height="1.25em"
                  />{{ $t("action.disable") }}
                </ElButton>
              </ElDropdownItem>
              <ElDropdownItem v-else-if="hasAction($route.name, 'enable')">
                <ElButton
                  title="enable"
                  :type="actionTypes['enable']"
                  link
                  @click="enableRow(row)"
                >
                  <Icon
                    :icon="actionIcon('enable')"
                    width="1.25em"
                    height="1.25em"
                  />{{ $t("action.enable") }}
                </ElButton>
              </ElDropdownItem>
              <ElDropdownItem v-if="hasAction($route.name, 'role')">
                <ElButton
                  title="roles"
                  :type="actionTypes['role']"
                  link
                  @click="configRole(row.id)"
                >
                  <Icon
                    :icon="actionIcon('role')"
                    width="1.25em"
                    height="1.25em"
                  />
                  {{ $t("action.role") }}
                </ElButton>
              </ElDropdownItem>
            </template>
          </ElDropdown>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElPagination
      layout="slot, ->, total, prev, pager, next, sizes"
      @change="pageChange"
      :total="total"
    >
      <template #default>
        {{
          $t("message.selectedTotal", {
            total: tableRef?.getSelectionRows().length
          })
        }}
      </template>
    </ElPagination>
  </ElCard>

  <!-- form -->
  <ElDialog
    v-model="visible"
    :title="form.id ? $t('action.modify') : $t('action.create')"
    :show-close="false"
    width="480"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem :label="$t('label.username')" prop="username">
            <ElInput
              v-model="form.username"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.username') })
              "
              :maxLength="50"
              :disabled="!!form.id"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('label.fullName')" prop="fullName">
            <ElInput
              v-model="form.fullName"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.fullName') })
              "
              :maxLength="50"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol>
          <ElFormItem :label="$t('label.email')" prop="email">
            <ElInput
              type="email"
              v-model="form.email"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.email') })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton title="cancel" @click="visible = false">
        <Icon :icon="actionIcon('cancel')" width="1.25em" height="1.25em" />{{
          $t("action.cancel")
        }}
      </ElButton>
      <ElButton
        title="submit"
        type="primary"
        :loading="saveLoading"
        @click="onSubmit(formRef!)"
      >
        <Icon :icon="actionIcon('submit')" width="1.25em" height="1.25em" />
        {{ $t("action.submit") }}
      </ElButton>
    </template>
  </ElDialog>

  <!-- roles -->
  <ElDialog v-model="roleVisible" :title="$t('action.role')" width="600">
    <div style="text-align: center">
      <ElTransfer
        v-model="userRoles"
        :props="{ key: 'id', label: 'name' }"
        :titles="[$t('label.unselected'), $t('label.selected')]"
        filterable
        :data="roles"
        @change="handleTransferRoleChange"
      />
    </div>
  </ElDialog>
</template>
