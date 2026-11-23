import { describe, expect, it } from 'vitest'
import { inflateRawSync } from 'node:zlib'
import { buildDocument } from '@/lib/documentModel'
import { buildDocxBlob } from '@/lib/docxBuilder'
import { createSampleResume } from '@/data/sampleResume'

/** 从 zip 里取出指定条目（docx 用 JSZip 生成，本地文件头里带有准确的压缩长度） */
function zipEntry(bytes: Uint8Array, wanted: string): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const dec = new TextDecoder()
  let offset = 0
  while (offset + 30 <= bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break
    const method = view.getUint16(offset + 8, true)
    const compressedSize = view.getUint32(offset + 18, true)
    const nameLen = view.getUint16(offset + 26, true)
    const extraLen = view.getUint16(offset + 28, true)
    const name = dec.decode(bytes.subarray(offset + 30, offset + 30 + nameLen))
    const dataStart = offset + 30 + nameLen + extraLen
    if (name === wanted) {
      const raw = bytes.subarray(dataStart, dataStart + compressedSize)
      return method === 0 ? dec.decode(raw) : inflateRawSync(raw).toString('utf8')
    }
    offset = dataStart + compressedSize
  }
  throw new Error(`zip 中未找到 ${wanted}`)
}

describe('DOCX 导出', () => {
  it('正文字符串与文档模型一致（含技术栈分组、技能描述、章节标题）', async () => {
    const resume = createSampleResume()
    const doc = buildDocument(resume)
    const blob = await buildDocxBlob(doc)
    const xml = zipEntry(new Uint8Array(await blob.arrayBuffer()), 'word/document.xml')
    const text = xml.replace(/<[^>]+>/g, '')

    for (const section of doc.sections) expect(text).toContain(section.title)
    for (const line of resume.skillLines) expect(text).toContain(line.text)
    for (const tech of resume.techs) expect(text, `技术栈 ${tech.name} 未进入 DOCX`).toContain(tech.name)
    for (const project of resume.projects) expect(text).toContain(project.name)
    for (const exp of resume.experiences) expect(text).toContain(exp.company)
    for (const edu of resume.educations) expect(text).toContain(edu.school)
    expect(text).toContain(resume.basic.phone)
    // A4 尺寸：11906 x 16838 twips
    expect(xml).toContain('w:w="11906"')
    expect(xml).toContain('w:h="16838"')
  })

  it('没有描述句时，DOCX 仍带技术栈名词', async () => {
    const resume = createSampleResume()
    resume.skillLines = []
    const doc = buildDocument(resume)
    const blob = await buildDocxBlob(doc)
    const xml = zipEntry(new Uint8Array(await blob.arrayBuffer()), 'word/document.xml')
    const text = xml.replace(/<[^>]+>/g, '')
    for (const tech of resume.techs) expect(text, `技术栈 ${tech.name} 未进入 DOCX`).toContain(tech.name)
  })
})
