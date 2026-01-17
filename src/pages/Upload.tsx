import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Upload as UploadIcon, X, Loader2, Film, Plus, Tag, Image as ImageIcon } from 'lucide-react';

interface PSpeech {
  id: string;
  content: string;
}

const Upload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadType, setUploadType] = useState<'video' | 'image'>('video');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('competitive');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  // Tags state
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      if (!tags.includes(newTag.trim())) {
        setTags([...tags, newTag.trim()]);
      }
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  // p言p语 state
  const [speeches, setSpeeches] = useState<PSpeech[]>([]);
  const [selectedSpeeches, setSelectedSpeeches] = useState<string[]>([]);
  const [addingSpeech, setAddingSpeech] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
    fetchSpeeches();
  }, [user, navigate]);

  const fetchSpeeches = async () => {
    const { data } = await supabase.from('p_speeches').select('*').order('created_at', { ascending: false });
    if (data) setSpeeches(data);
  };

  const toggleSpeech = (id: string) => {
    if (selectedSpeeches.includes(id)) {
      setSelectedSpeeches(selectedSpeeches.filter(s => s !== id));
    } else {
      setSelectedSpeeches([...selectedSpeeches, id]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      const validTypes = uploadType === 'video' ? 'video/' : 'image/';
      if (!selectedFile.type.startsWith(validTypes)) {
        setError(`请选择有效的${uploadType === 'video' ? '视频' : '图片'}文件`);
        return;
      }
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const validTypes = uploadType === 'video' ? 'video/' : 'image/';
      if (!droppedFile.type.startsWith(validTypes)) {
        setError(`请选择有效的${uploadType === 'video' ? '视频' : '图片'}文件`);
        return;
      }
      setFile(droppedFile);
      setPreviewUrl(URL.createObjectURL(droppedFile));
      setError(null);
    }
  };

  const getVideoDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = function() {
        window.URL.revokeObjectURL(video.src);
        resolve(Math.round(video.duration));
      };
      video.onerror = function() {
        resolve(0);
      };
      video.src = URL.createObjectURL(file);
    });
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user) return;

    setUploading(true);
    setError(null);

    try {
      let duration = 0;
      if (uploadType === 'video') {
        duration = await getVideoDuration(file);
      }
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const bucketName = uploadType === 'video' ? 'videos' : 'gallery';

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(fileName);

      if (uploadType === 'video') {
        // Insert video record into database
        const { data: videoData, error: dbError } = await supabase.from('videos').insert({
          user_id: user.id,
          title,
          description,
          category,
          file_path: publicUrl,
          duration,
          view_count: 0,
        }).select().single();

        if (dbError) throw dbError;

        // Insert tags for video
        if (tags.length > 0 && videoData) {
          for (const tagName of tags) {
            const { data: tagData, error: tagError } = await supabase
              .from('tags')
              .select('id')
              .eq('name', tagName)
              .single();

            let tagId = tagData?.id;

            if (!tagId) {
               const { data: newTagData, error: createTagError } = await supabase
                .from('tags')
                .insert({ name: tagName })
                .select('id')
                .single();
              
              if (createTagError && createTagError.code !== '23505') {
                 console.error('Error creating tag:', createTagError);
                 continue;
              }
              if (!newTagData) {
                 const { data: existingTag } = await supabase.from('tags').select('id').eq('name', tagName).single();
                 tagId = existingTag?.id;
              } else {
                 tagId = newTagData.id;
              }
            }
            
            if (tagId) {
               await supabase.from('video_tags').insert({
                 video_id: videoData.id,
                 tag_id: tagId
               });
            }
          }
        }

        // Insert p_speeches for video
        if (selectedSpeeches.length > 0 && videoData) {
          const speechInserts = selectedSpeeches.map(speechId => ({
            video_id: videoData.id,
            p_speech_id: speechId
          }));
          
          const { error: speechError } = await supabase
            .from('video_p_speeches')
            .insert(speechInserts);
            
          if (speechError) console.error('Error linking speeches:', speechError);
        }
      } else {
        // Insert image record into database
        const { error: dbError } = await supabase.from('images').insert({
          user_id: user.id,
          title,
          description,
          file_path: publicUrl,
        });

        if (dbError) throw dbError;
      }

      navigate(uploadType === 'video' ? '/' : '/gallery');
    } catch (err: any) {
      setError(err.message || '上传失败，请重试');
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-white mb-6">上传内容</h1>
      
      {/* Type Selection */}
      <div className="flex space-x-4 mb-8">
        <button
          onClick={() => {
            setUploadType('video');
            setFile(null);
            setPreviewUrl(null);
          }}
          className={`flex-1 flex items-center justify-center p-4 rounded-lg border-2 transition-all ${
            uploadType === 'video' 
              ? 'border-orange-500 bg-orange-500/10 text-orange-500' 
              : 'border-slate-700 bg-slate-800 text-gray-400 hover:border-slate-600'
          }`}
        >
          <Film className="h-6 w-6 mr-2" />
          <span className="font-medium">上传视频</span>
        </button>
        <button
          onClick={() => {
            setUploadType('image');
            setFile(null);
            setPreviewUrl(null);
          }}
          className={`flex-1 flex items-center justify-center p-4 rounded-lg border-2 transition-all ${
            uploadType === 'image' 
              ? 'border-orange-500 bg-orange-500/10 text-orange-500' 
              : 'border-slate-700 bg-slate-800 text-gray-400 hover:border-slate-600'
          }`}
        >
          <ImageIcon className="h-6 w-6 mr-2" />
          <span className="font-medium">上传图片</span>
        </button>
      </div>

      <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded text-sm">
            {error}
          </div>
        )}

        {!file ? (
          <div
            className="border-2 border-dashed border-slate-600 rounded-lg p-12 text-center hover:border-orange-500 transition-colors cursor-pointer"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-4 text-gray-400">
              拖拽{uploadType === 'video' ? '视频' : '图片'}文件到此处或点击选择
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {uploadType === 'video' ? '支持 MP4, WebM 等格式' : '支持 JPG, PNG, GIF 等格式'}
            </p>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept={uploadType === 'video' ? 'video/*' : 'image/*'}
              onChange={handleFileChange}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <div className={`relative bg-black rounded-lg overflow-hidden ${uploadType === 'video' ? 'aspect-video' : 'aspect-auto max-h-[500px]'} group flex justify-center`}>
              {uploadType === 'video' ? (
                <video src={previewUrl || ''} className="w-full h-full object-contain" controls />
              ) : (
                <img src={previewUrl || ''} className="max-w-full max-h-full object-contain" alt="Preview" />
              )}
              <button
                onClick={clearFile}
                className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white hover:bg-red-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-6">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-300">
                  标题
                </label>
                <input
                  type="text"
                  id="title"
                  required
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`给你的${uploadType === 'video' ? '录像' : '图片'}起个标题`}
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-300">
                  描述
                </label>
                <textarea
                  id="description"
                  rows={4}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="描述一下这个精彩时刻..."
                />
              </div>

              {uploadType === 'video' && (
                <>
                  <div>
                    <label htmlFor="category" className="block text-sm font-medium text-gray-300">
                      分类
                    </label>
                    <select
                      id="category"
                      className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="competitive">排位赛</option>
                      <option value="unrated">普通模式</option>
                      <option value="deathmatch">死斗模式</option>
                      <option value="highlights">精彩集锦</option>
                      <option value="tutorial">教学视频</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      标签 (按回车添加)
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-600 text-white"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="ml-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full text-orange-200 hover:bg-orange-700 hover:text-white focus:outline-none"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={handleAddTag}
                        placeholder="输入标签后按回车..."
                        className="block w-full px-3 py-2 pl-10 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                      />
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Tag className="h-4 w-4 text-gray-400" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      p言p语 (语音标签)
                    </label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {speeches.length === 0 && (
                        <p className="text-gray-500 text-sm">暂无p言p语，请先去“p言p语”栏目添加</p>
                      )}
                      {speeches.map((speech) => (
                        <button
                          key={speech.id}
                          type="button"
                          onClick={() => toggleSpeech(speech.id)}
                          className={`px-3 py-1 rounded-full text-sm transition-colors ${
                            selectedSpeeches.includes(speech.id)
                              ? 'bg-orange-600 text-white'
                              : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                          }`}
                        >
                          {speech.content}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      上传中...
                    </>
                  ) : (
                    <>
                      <UploadIcon className="-ml-1 mr-2 h-5 w-5" />
                      {uploadType === 'video' ? '发布录像' : '发布图片'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Upload;
