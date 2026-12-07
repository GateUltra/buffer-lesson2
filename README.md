# Buffer Insertion 02 · Wire R/C model

[进入中文课堂](https://gateultra.github.io/buffer-lesson2/?lang=zh) · [Open the English lesson](https://gateultra.github.io/buffer-lesson2/?lang=en)

[教师任务 #54](https://github.com/yongfu-li/eda-learning/issues/54) 对应缓冲器插入第二课。老师的小网络有两条一样长的分支，为什么估算延迟分别为 27 和 25.2？课程从数格子开始，逐步分开导线电阻、导线电容和末端负载。

## 打开课堂

Windows 用户在装有 Python 3 的电脑上解压整个压缩包，双击 `START_PREVIEW.cmd`，演示期间保持启动窗口开启。也可在本目录运行：

```powershell
python serve_site.py --directory site --port 8832
```

访问 `http://127.0.0.1:8832/`。右上角可切换中英文。打开课堂后，实验图底边直接显示当前页面语言的字幕。可独立选英文、中文或关闭字幕，配音可选英式、美式、印度英语和普通话。

上台放映可直接打开 `site/media/lesson-present.mp4`，英式旁白的逐句英文字幕已印入讲解画面。`site/media/lesson.mp4` 提供相同讲解和可切换的中英字幕轨，英语字幕为默认轨。

## 动手与续讲

听讲时，导师的金色记号会移到本句正在讨论的对象。接手实验后点「请导师演示一步」，可对照图上虚线预测和当前读数。点「收起演示」或继续拖动，就能回到自己的方案。

第 01–03 章由奥利弗·亥维赛追踪一段导线的电阻、电容和末端负载。第 04 章开尔文勋爵接过平方律实验，陪学生完成最终延迟预算挑战。 每位导师有五张插画，网站和 MP4 共用同一套出场规则。可在课堂的「讲稿与来源」中查看人物介绍及史料。

- 在讲解中点选分支，或点「我来试试」接手实验，分别查看导线自身与接收端负载的贡献。
- 改动接收端，观察长度和两项延迟怎样变化。在设计挑战里，找出给定预算能够支持的最长整数格路线。
- 科学家会根据当前状态点评。「回到原处续讲」会恢复接手前的位置与播放状态。页面下方有习题、讲稿和模型说明。

## 编辑

双语分镜及旁白在 `site/cues.js`，模型、SVG 场景、挑战与习题在 `site/lesson.js`，科学家语音规则在 `site/mentor-lines.js`。教师参数、单边 Elmore 估算的假设及手算例见 `COURSE_SOURCES.md`。在制作工作区，`Course_Player_Production` 提供脚本，可从课程目录中的音频缓存重新合成和导出。
