import { Link } from 'react-router-dom'
import { useConfig } from '../context/ConfigContext'

export default function Footer() {
  const { config } = useConfig()

  return (
    <footer className="bg-dark border-t border-gray-800 mt-12">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-lg font-bold gradient-text mb-3">{config.site_name || '小象单机游戏'}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              {config.site_description || '上千资源✦每日更新，搜一搜✦你想找的✦登陆购买✦包后续更新'}
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-3">快速导航</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/" className="hover:text-white">首页</Link></li>
              <li><Link to="/category" className="hover:text-white">全部分类</Link></li>
              <li><Link to="/vip" className="hover:text-white">会员中心</Link></li>
              <li><Link to="/faq" className="hover:text-white">常见问题</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-3">联系方式</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              {config.contact_qq && <li>QQ: {config.contact_qq}</li>}
              {config.contact_wechat && <li>微信: {config.contact_wechat}</li>}
              {config.contact_email && <li>邮箱: {config.contact_email}</li>}
              {config.contact_tg && (
                <li><a href={config.contact_tg} target="_blank" rel="noreferrer" className="hover:text-white">✈️ Telegram 群</a></li>
              )}
              {config.kefu_url && (
                <li><a href={config.kefu_url} target="_blank" rel="noreferrer" className="hover:text-white">💬 在线客服</a></li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-3">关于我们</h4>
            <p className="text-sm text-gray-400 leading-relaxed">
              {config.footer_about || '本站资源皆亲自测试，绿色无毒！致力于为广大用户提供一个清爽健康的游戏资源平台。'}
            </p>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-sm text-gray-500">
          <p>{config.copyright_text || `© ${new Date().getFullYear()} ${config.site_name || '小象单机游戏'} All Rights Reserved.`}</p>
          {config.icp && <p className="mt-1">{config.icp}</p>}
          {config.icp_police && <p className="mt-1">{config.icp_police}</p>}
        </div>
      </div>
    </footer>
  )
}
